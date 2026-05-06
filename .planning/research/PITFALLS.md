# Pitfalls Research

**Domain:** Adding email/password + Google OAuth + Apple OAuth + JWT persistence to an existing React Native (Expo managed) + NestJS + MongoDB app
**Researched:** 2026-04-07
**Confidence:** HIGH — findings are verified against official Expo, Apple, Google, and NestJS documentation, plus widely-reproduced community failure modes

---

## Critical Pitfalls

Mistakes that cause demo-breaking failures, security holes, or forced rewrites.

---

### Pitfall 1: Apple only sends email and name on the FIRST authorization — ever

**What goes wrong:**
`AppleAuthenticationCredential.email` and `.fullName` are `null` on every login after the user's initial authorization. A backend that expects email in every Apple payload will fail all returning users with a null-reference error or reject the login entirely.

**Why it happens:**
Apple's privacy design intentionally sends PII only once — at initial app authorization. After that, Apple sends only the stable `user` identifier (an opaque string). The user can revoke and re-grant permission, but under normal use you will never see the email again after login #1. Name fields (`givenName`, `familyName`) behave identically. This also applies in Expo Go — the simulator sends no user info at all.

**How to avoid:**
- Persist email and name to your database the instant they are received (before any async operation that could fail), treating the first-login window as a single atomic transaction.
- Design your `POST /auth/apple` endpoint to handle two cases explicitly: `if (email) { upsert user with email and appleId } else { find user by appleId only }`.
- Never look up Apple users by email alone — always use the stable `user` identifier as the primary key for Apple accounts in your User document.
- Cache the name locally using `expo-secure-store` keyed on the Apple `user` ID as a backstop if the backend call fails.

**Warning signs:**
- Apple Sign-In works perfectly the first time, then silently fails for the same account on the second attempt.
- Test by revoking the app in iOS Settings → Apple ID → Password & Security → Apps Using Apple ID, then re-authorizing to simulate a "first login" again.

**Phase to address:** Auth phase (email/password + OAuth endpoints), before any Apple Sign-In is wired up.

---

### Pitfall 2: Apple Sign-In is iOS-only — Android will silently render nothing

**What goes wrong:**
`expo-apple-authentication` renders an empty component on Android with no error thrown in production. In development it logs a warning. If your auth screen conditionally renders the Apple button without a platform check, Android users see a blank gap where a button should be, or the screen layout breaks.

**Why it happens:**
`expo-apple-authentication` explicitly does not support Android or web. The `AppleAuthenticationButton` component returns null on non-iOS platforms. The App Store requires Apple Sign-In to be offered if any other third-party sign-in is offered, but this rule only applies to iOS submissions.

**How to avoid:**
Always gate behind both a platform check and an availability check:
```typescript
import { Platform } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';

const [appleAvailable, setAppleAvailable] = useState(false);
useEffect(() => {
  if (Platform.OS === 'ios') {
    AppleAuthentication.isAvailableAsync().then(setAppleAvailable);
  }
}, []);

// Only render if available:
{appleAvailable && <AppleAuthentication.AppleAuthenticationButton ... />}
```

For this project's Android APK target: Apple Sign-In simply does not exist. This is expected and correct — hide the button entirely on Android via `Platform.OS === 'ios'`. Do not attempt to polyfill it.

**Warning signs:**
- Auth screen layout looks misaligned on Android.
- No error in logs, just a missing element.

**Phase to address:** Auth phase, when building the sign-in screen UI.

---

### Pitfall 3: Google Sign-In on Android returns DEVELOPER_ERROR (code 10) — SHA-1 fingerprint mismatch

**What goes wrong:**
Google Sign-In returns `ApiException: 10 DEVELOPER_ERROR` at runtime on Android. The app builds and installs without errors. The sign-in sheet either never appears or immediately dismisses. This is the single most commonly reported Google Sign-In failure in the React Native ecosystem.

**Why it happens:**
Google verifies the APK's signing certificate SHA-1 fingerprint against what is registered in your OAuth 2.0 Client ID in Google Cloud Console. EAS Build signs the APK with its own managed keystore — a completely different key from your local debug keystore. If you only register one fingerprint, builds signed with the other will always fail.

**How to avoid — register all three SHA-1 fingerprints:**

1. **Local debug SHA-1** (for running on device from Android Studio):
   `keytool -keystore ~/.android/debug.keystore -list -v` (password: `android`)

2. **EAS managed keystore SHA-1** (for all EAS builds):
   After your first `eas build`, run `eas credentials` → select Android → the SHA-1 is shown under keystore details.
   Or: `eas credentials --platform android` to view directly.

3. **Expo Go SHA-1** (if testing in Expo Go client):
   Use the Expo Go app's SHA-1, which is documented at the `@react-native-google-signin/google-signin` Expo setup page.

Each SHA-1 must be added as a **separate Android OAuth 2.0 Client ID** in Google Cloud Console (not combined into one). All three `client_id` values go into `google-services.json`.

**Also:** The `webClientId` in `GoogleSignin.configure()` must be the OAuth client of type **WEB** (not Android). The web client ID is required for the `idToken` to be included in the sign-in result. Without it, `userInfo.idToken` is null and backend verification fails.

**Warning signs:**
- `DEVELOPER_ERROR` = SHA-1 mismatch or wrong `webClientId` type.
- `idToken` is null = `webClientId` not set or set to the Android client ID instead of the Web client ID.

**Phase to address:** Auth phase, Google Sign-In integration step. Must be done before EAS build testing.

---

### Pitfall 4: Apple identity token nonce — raw vs hashed confusion causes silent verification failure

**What goes wrong:**
Backend Apple token verification fails intermittently or always, with no clear error message. The nonce claim in Apple's JWT does not match what the backend computes.

**Why it happens:**
Apple's protocol requires you to send a SHA-256 **hash** of the nonce to Apple (not the raw nonce). Apple then embeds that hash in the `nonce` claim of the identity token it returns. On the backend, to verify, you must hash your raw nonce again and compare to the token claim. Developers commonly:
- Send the raw nonce to Apple (wrong — Apple rejects it or ignores nonce verification)
- Try to verify the raw nonce against Apple's token claim (wrong — Apple stores the hash)
- Skip nonce verification entirely (insecure — replay attack vector)

**How to avoid:**
```typescript
// Mobile (client) — generate raw nonce, hash it, send hash to Apple:
import * as Crypto from 'expo-crypto';

const rawNonce = Math.random().toString(36).substring(2, 18);
const hashedNonce = await Crypto.digestStringAsync(
  Crypto.CryptoDigestAlgorithm.SHA256,
  rawNonce
);

const credential = await AppleAuthentication.signInAsync({
  requestedScopes: [
    AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
    AppleAuthentication.AppleAuthenticationScope.EMAIL,
  ],
  nonce: hashedNonce,  // send the HASH to Apple
});

// Send to backend: { identityToken: credential.identityToken, nonce: rawNonce }
// (send the RAW nonce to your backend, not the hash)
```

```typescript
// Backend (NestJS) — verify by hashing the received raw nonce:
import * as crypto from 'crypto';

const expectedNonceHash = crypto
  .createHash('sha256')
  .update(rawNonce)  // raw nonce received from client
  .digest('hex');

// The decoded Apple JWT's `nonce` claim should equal expectedNonceHash
```

**Warning signs:**
- Apple Sign-In succeeds on client but backend returns 401 with a JWT verification error.
- Nonce mismatch in JWT claim validation logs.

**Phase to address:** Auth phase, Apple Sign-In backend verification endpoint.

---

### Pitfall 5: Apple identity token verification requires fetching Apple's public keys at runtime

**What goes wrong:**
NestJS backend attempts to verify the Apple `identityToken` using a static key or wrong audience, and verification silently fails or throws. Alternatively, verification passes but an expired/revoked token is accepted because issuer/audience claims are not checked.

**Why it happens:**
Apple's `identityToken` is a standard JWT signed with Apple's private key. To verify it you must fetch Apple's current public keys from `https://appleid.apple.com/auth/keys`, match the `kid` (key ID) in the token header, and use the correct key. You must also validate:
- `iss` (issuer) === `https://appleid.apple.com`
- `aud` (audience) === your app's bundle ID (e.g., `com.ridetogether.app`)
- `exp` is not expired
- `nonce` matches (see Pitfall 4)

**How to avoid:**
Use `apple-signin-auth` npm package in your NestJS service — it handles key fetching, rotation, and claim validation:
```bash
npm install apple-signin-auth
```
```typescript
import appleSignin from 'apple-signin-auth';

const applePayload = await appleSignin.verifyIdToken(identityToken, {
  audience: 'com.ridetogether.app',  // must match your bundle ID exactly
  ignoreExpiration: false,
});
// applePayload.sub = stable Apple user ID
// applePayload.email = present only on first login
```

Do not implement Apple public key fetching manually — Apple rotates keys and the logic is error-prone.

**Warning signs:**
- Backend logs show JWT decode succeeds but verification throws `invalid audience` or `invalid issuer`.
- Apple Sign-In works in dev (where you may be looser about validation) but fails in production with a proper bundle ID.

**Phase to address:** Auth phase, `POST /auth/apple` backend endpoint.

---

### Pitfall 6: JWT auth state hydration causes a flash of the wrong screen on app restart

**What goes wrong:**
On app restart, the user briefly sees the login screen before being redirected to the main app (or vice versa). In the worst case, the navigation system tries to redirect before it has mounted, throwing a React Navigation error: `"Couldn't navigate to route..."`.

**Why it happens:**
`SecureStore.getItemAsync('jwt')` is async. The auth context initializes with `token = null` (not authenticated), causing the router to render the login screen. Milliseconds later, the token resolves and the router pushes to the home screen. Users see the flash. If navigation is triggered during an unmounted component this throws.

**How to avoid:**
Keep the splash screen open until the token restoration is complete:
```typescript
// In your root layout (e.g., app/_layout.tsx with Expo Router):
import * as SplashScreen from 'expo-splash-screen';

SplashScreen.preventAutoHideAsync();

export function RootLayout() {
  const [isAuthLoaded, setIsAuthLoaded] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    SecureStore.getItemAsync('jwt')
      .then((stored) => setToken(stored))
      .finally(() => {
        setIsAuthLoaded(true);
        SplashScreen.hideAsync();
      });
  }, []);

  if (!isAuthLoaded) return null; // splash screen is still visible

  return <AuthContext.Provider value={token}>...</AuthContext.Provider>;
}
```

Never conditionally navigate in a `useEffect` during the initial render. Use the router's redirect declaratively based on the resolved auth state.

**Warning signs:**
- Login screen flashes briefly on every app open for authenticated users.
- `"Couldn't navigate to route"` error in logs on app cold start.

**Phase to address:** Auth phase, auth context + navigation guard implementation.

---

### Pitfall 7: JWT 401 with no global handler causes silent failures and ghost loading states

**What goes wrong:**
After the JWT expires, every authenticated API call returns 401. Without a centralized handler, each screen silently shows an empty state or freezes at a loading spinner. The user has no idea they are logged out and cannot navigate to re-authenticate without force-quitting the app.

**Why it happens:**
Each API call handles its own errors. There is no single place where "this is a 401 — session is expired — go to login" is enforced. JWT expiry is often discovered in production when QA tests a session that was issued a week ago.

**How to avoid:**
Implement an Axios response interceptor before building any authenticated screen:
```typescript
// src/api/client.ts
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';

export const api = axios.create({ baseURL: process.env.EXPO_PUBLIC_API_URL });

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('jwt');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error.response?.status === 401) {
      await SecureStore.deleteItemAsync('jwt');
      router.replace('/(auth)/login'); // replace, not push — no back to authenticated screens
    }
    return Promise.reject(error);
  }
);
```

Set JWT expiry long enough for the demo scenario (30 days for demo builds). For an academic MVP, refresh token rotation is unnecessary complexity — use a long-lived token instead.

**Warning signs:**
- Empty screens after leaving the app open overnight.
- No redirect to login when manually expiring a token in the database.

**Phase to address:** Auth phase, immediately when building the API client — before any authenticated screens.

---

### Pitfall 8: expo-secure-store 2048-byte value limit and key naming restrictions

**What goes wrong:**
`SecureStore.setItemAsync` silently fails on iOS or throws on Android when:
- The key contains characters outside `[A-Za-z0-9._-]` (no spaces, colons, or slashes)
- The stored value exceeds the platform's keychain item size limit (historically ~2048 bytes on some iOS versions; Expo does not enforce a cap but native errors surface at runtime)

JWTs for this project are typically 200–400 bytes and will not hit the limit. The risk is storing a serialized user object alongside the token.

**How to avoid:**
- Store only the raw JWT string in SecureStore. Do not serialize user profile data into the stored value.
- Use simple key names: `jwt_token`, `apple_user_id`, `google_user_id` — alphanumeric with underscores only.
- Keep user profile state in React Context or Zustand, hydrated from the JWT claims on startup, not from SecureStore.
- If you ever need to store more than ~1800 bytes, store a short reference key in SecureStore and the payload in AsyncStorage (unencrypted, but for non-sensitive data like display name this is acceptable).

**Warning signs:**
- `SecureStore.setItemAsync` returns without throwing but the value is not readable on subsequent `getItemAsync` calls.
- Works in Expo Go but fails in a real build.

**Phase to address:** Auth phase, token persistence step.

---

### Pitfall 9: Multiple OAuth providers sharing an email — account collision

**What goes wrong:**
A user who has an email/password account signs in with Google using the same email address. Your backend creates a second user document for the same email, or throws a duplicate key error, or silently overwrites the existing account. The user now has two accounts with no link between them.

**Why it happens:**
Email/password auth stores email directly. Google Sign-In provides an email in the `idToken` payload. If your `POST /auth/google` endpoint does `User.create({ email, googleId })` without first checking for an existing user with that email, duplicates are created. Apple makes this worse because it can provide a relay email (e.g., `abc123@privaterelay.appleid.com`) which will never collide with a real email, but the user's real email is returned on first sign-in and a savvy user could sign up with their real email by both methods.

**How to avoid:**
Design your User schema and auth endpoints around a multi-provider upsert from the start:
```typescript
// User schema: separate provider IDs, email is the linking key
interface User {
  email: string;           // unique index — the canonical identity
  passwordHash?: string;   // present if they registered with email/password
  googleId?: string;       // present if they ever signed in with Google
  appleId?: string;        // present if they ever signed in with Apple
}
```

In `POST /auth/google`:
```typescript
// 1. Verify idToken, extract email + googleId
// 2. Find user by email OR googleId (either is sufficient to identify them)
// 3. If found: update user.googleId = googleId (link the provider)
// 4. If not found: create new user
// 5. Issue your app's JWT regardless
const user = await User.findOneAndUpdate(
  { $or: [{ email }, { googleId }] },
  { $setOnInsert: { email }, $set: { googleId } },
  { upsert: true, new: true }
);
```

Apply the same pattern for Apple (with `appleId` instead of `googleId`).

**Warning signs:**
- Unique index violation on `email` field when signing in with a second provider.
- User reports "I have two accounts" or "my rides disappeared" after switching sign-in methods.

**Phase to address:** Auth phase, user schema design and all three auth endpoints — must be consistent across all three providers.

---

### Pitfall 10: google-services.json not in repo causes silent EAS Build failures

**What goes wrong:**
`eas build` exits with `google-services.json is missing` or `Path to google-services.json is not defined`. This only surfaces at build time, not in local development. The error is common and has multiple open GitHub issues against eas-cli.

**Why it happens:**
`google-services.json` is commonly added to `.gitignore` because developers mistakenly treat it as a secret. It is not — it contains only OAuth client IDs, not API keys. EAS Build clones your repo and runs `expo prebuild`, which requires the file to be present. Attempts to pass it as an EAS secret or environment variable frequently fail due to path resolution issues during prebuild.

**How to avoid:**
Commit `google-services.json` to the repo. It is safe to commit — the values inside are client-facing identifiers, not server secrets. The `app.json` reference must be correct:
```json
{
  "expo": {
    "android": {
      "googleServicesFile": "./google-services.json"
    }
  }
}
```

Similarly, `GoogleService-Info.plist` (for iOS Google Sign-In) should be committed and referenced in `app.json` under `expo.ios.googleServicesFile`.

**Warning signs:**
- Build works locally (Expo Go) but EAS Build fails at the prebuild step.
- Error message references `google-services.json` path not found.

**Phase to address:** Auth phase, initial EAS build setup.

---

### Pitfall 11: NestJS circular dependency — AuthModule and UserModule referencing each other

**What goes wrong:**
NestJS throws `Nest cannot create the AuthModule instance. The module at index [0] of the AuthModule "imports" array is undefined.` or a circular dependency warning that causes one module to initialize as `undefined`. Auth guards stop working silently.

**Why it happens:**
`AuthModule` needs `UserService` to look up users during login. `UserModule` wants `JwtAuthGuard` from `AuthModule` to protect its own routes. Each imports the other, creating a circular reference NestJS's DI system cannot resolve at startup.

**How to avoid:**
Break the cycle structurally. The correct design for this project:
- `UserModule` exports `UserService`
- `AuthModule` imports `UserModule` (to use `UserService` for login/lookup)
- `AuthModule` exports `JwtAuthGuard` and `JwtModule`
- Route controllers in any module apply `@UseGuards(JwtAuthGuard)` — `UserController` does not need to import `AuthModule`, it just applies the guard as a decorator
- If a circular import is truly unavoidable, use `forwardRef(() => UserModule)` / `forwardRef(() => AuthModule)` on both sides

**Warning signs:**
- NestJS circular dependency warning at startup.
- A service resolves as `undefined` when injected (the classic circular dep symptom).
- Auth guard stops working after adding a new module.

**Phase to address:** Auth phase, AuthModule and UserModule scaffolding.

---

## Moderate Pitfalls

---

### Pitfall 12: React Native has no CORS restriction — debugging CORS in the wrong place

**What goes wrong:**
Developer spends hours debugging CORS configuration trying to fix 401s or network errors in the React Native app. The mobile app is not affected by CORS (it sends no Origin header). The real issue is something else entirely.

**Why it happens:**
CORS is a browser security mechanism. React Native's native HTTP stack is not a browser and does not enforce same-origin policy. Developers who came from web development instinctively blame CORS for any cross-origin network error.

**How to avoid:**
Enable CORS in NestJS for Swagger UI and any future web client, then stop thinking about it for mobile:
```typescript
app.enableCors({
  origin: true,
  credentials: true,
});
```
When you see a 401 in the React Native app, the cause is always one of: wrong token, expired token, missing Authorization header, wrong endpoint URL, or backend guard misconfiguration — never CORS.

**Warning signs:**
- `Network request failed` in React Native with no status code — likely a bad URL or the server is down, not CORS.
- 401 in React Native — check the Authorization header is being sent (log `axios.defaults.headers` or add request logging).

**Phase to address:** Auth phase, during API client setup.

---

### Pitfall 13: MongoDB Atlas M0 connection limits — pool exhaustion under EAS + Railway

**What goes wrong:**
Atlas throws `MongoServerSelectionError: connection pool cleared` or `too many open connections`. This surfaces in production or load tests, not in local development.

**Why it happens:**
M0 free tier has a hard limit of 500 connections. Mongoose's default pool is 5 per `mongoose.connect()` call, which is fine for a single instance. However, Railway can spin up multiple instances, and each opens its own pool. Combined with the existing `maxPoolSize: 5` already configured in this project (see v1.0 decisions), this is already mitigated.

**How to avoid:**
The existing `maxPoolSize: 5` in `MongooseModule.forRootAsync` is correct for this project. Do not increase it. Verify it is still in `app.module.ts` when adding auth — auth operations add login/register queries but not enough to warrant increasing the pool.

**Phase to address:** Already addressed in v1.0. Verify it is still present after auth module additions.

---

### Pitfall 14: JWT sign configuration — algorithm mismatch between sign and verify

**What goes wrong:**
NestJS `JwtModule.register()` defaults to HS256. If `JWT_SECRET` is accidentally set to a very short string (under 32 bytes), some JWT libraries reject it at verification time with a `secretOrPrivateKey must have a value` or `invalid signature` error. More subtly: if the algorithm is changed in one place but not another, tokens sign but never verify.

**How to avoid:**
- Use a strong, random `JWT_SECRET` — minimum 32 characters, ideally a UUID or long random hex string. Generate once with `openssl rand -hex 32` and put it in `.env`.
- Set a consistent `expiresIn` — `'7d'` for this project's MVP, `'30d'` for demo builds where you don't want expiry surprises mid-demo.
- Never change the `algorithm` option unless you have a specific reason. HS256 is correct for this stack.

**Warning signs:**
- `invalid signature` in JWT verification logs — wrong secret or algorithm mismatch.
- `jwt malformed` — token was corrupted in storage or transmission.

**Phase to address:** Auth phase, `AuthModule` / `JwtModule` configuration.

---

### Pitfall 15: expo-apple-authentication cannot be tested in Expo Go or on the iOS Simulator

**What goes wrong:**
`expo-apple-authentication` throws `ERR_APPLE_AUTHENTICATION_UNAVAILABLE` in Expo Go and on the iOS Simulator. If your auth flow does not handle this gracefully, the entire auth screen crashes during development.

**Why it happens:**
Apple Sign-In requires a real device with a signed-in Apple ID, a development build with your bundle ID's Apple Sign-In entitlement provisioned. Expo Go runs under Expo's bundle ID, not yours, which fails the entitlement check.

**How to avoid:**
- During development, test Apple Sign-In only with `eas build --profile development` installed on a real iOS device.
- The `isAvailableAsync()` check (see Pitfall 2) prevents crashes in environments where Apple Sign-In is unavailable.
- For simulator/Expo Go development, stub the Apple Sign-In button to show a mock login flow so the rest of the auth screen can be tested.

**Phase to address:** Auth phase. Accepted limitation of the Expo managed workflow.

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Single long-lived JWT, no refresh tokens | Simpler implementation, no token rotation logic | User stays logged in with stale permissions if account is compromised | Acceptable for this MVP — use 7-day expiry; switch to refresh tokens if the project grows |
| `JWT_SECRET` hardcoded in `.env.example` | Faster dev onboarding | If the example value is used in production, tokens can be forged by anyone who reads the repo | Never — generate a unique secret per environment; never commit the actual secret |
| Skip nonce verification for Apple Sign-In | Simpler backend Apple endpoint | Replay attack vulnerability — an intercepted `identityToken` can be replayed | Never — nonce verification is a 10-line addition |
| Store Google `idToken` without verifying with Google's tokeninfo API | Faster implementation | Accepting forged tokens from malicious clients | Never — always verify on the backend with `google-auth-library` or manual JWKS verification |
| Ignore the "email only on first Apple login" case | Backend is simpler | All returning Apple users fail to authenticate | Never — this is a required pattern for Apple Sign-In |
| `origin: '*'` in NestJS CORS with `credentials: true` | Seems to "open everything up" | Browsers reject this combination (CORS spec); breaks Swagger UI | Never — use `origin: true` (reflect) instead |

---

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Google Sign-In Android | Registering only the local debug SHA-1 in Google Cloud Console | Register debug SHA-1 + EAS keystore SHA-1 + Expo Go SHA-1 as three separate Android OAuth clients |
| Google Sign-In NestJS | Using `androidClientId` as `webClientId` in `GoogleSignin.configure()` | Use the OAuth client of type **WEB** as `webClientId`; this is what enables `idToken` in the sign-in result |
| Google idToken backend verification | Verifying with wrong audience or skipping audience check | Use `google-auth-library`'s `verifyIdToken()` with your `webClientId` as the audience |
| Apple Sign-In nonce | Sending raw nonce to Apple | SHA-256 hash the nonce on the client; send hash to Apple; send raw nonce to backend; backend re-hashes to verify |
| Apple identity token | Manual JWT decode without verifying signature | Use `apple-signin-auth` npm package — handles JWKS rotation, issuer, audience, and expiry validation |
| expo-secure-store | Key with colons or spaces | Use only `[A-Za-z0-9._-]` characters in key names |
| NestJS JwtModule | `JWT_SECRET` from `ConfigService` with `forRoot` | Use `forRootAsync` with `useFactory` and inject `ConfigService` — `forRoot` runs before env vars are loaded |
| Axios + JWT | Adding token manually to every `axios.get()` call | Use a request interceptor — one place to add the Bearer header for all calls |
| EAS Build + google-services.json | Adding to `.gitignore` | Commit the file — it contains no secrets, only client IDs |

---

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Accepting `idToken` from Google/Apple without backend verification | Forged tokens pass authentication — any user can claim any identity | Always verify tokens on the backend using the provider's official library or JWKS endpoint |
| Not checking audience (`aud`) in Apple/Google JWT | A token from a different app (same user, different bundle ID) is accepted | Verify `aud === your_bundle_id` (Apple) and `aud === your_web_client_id` (Google) |
| Storing JWT in AsyncStorage | JWT is readable without authentication on a rooted/jailbroken device | Use `expo-secure-store` for all token storage — backed by iOS Keychain and Android Keystore |
| Short JWT secret (under 32 chars) | Brute-force attacks on HMAC-signed tokens become feasible | Generate with `openssl rand -hex 32` — 64 hex chars = 256-bit key |
| Exposing `/auth/*` routes without rate limiting | Credential stuffing and brute-force login attacks | Add `throttler` guard from `@nestjs/throttler` on login and register endpoints |
| Trusting `email` from Apple after first login | Second-login email is null but backend code may treat null email as a bypass | Always find returning Apple users by `appleId`, never by email alone after first login |

---

## "Looks Done But Isn't" Checklist

- [ ] **Google Sign-In:** Works in Expo Go dev but not in EAS build — verify EAS keystore SHA-1 is registered in Google Cloud Console
- [ ] **Apple Sign-In:** Works first time but fails on second login — verify email-null case is handled and user is found by `appleId`
- [ ] **Apple Sign-In:** Button renders on Android — verify `Platform.OS === 'ios'` guard is in place
- [ ] **JWT persistence:** App shows login screen on every restart — verify splash screen holds until `SecureStore.getItemAsync` resolves
- [ ] **JWT expiry:** 401s show blank screens — verify Axios response interceptor is in place and routes to login
- [ ] **Auth guard:** Protected routes accessible without token — verify `JwtAuthGuard` is applied to all non-public endpoints
- [ ] **Backend Apple verification:** `identityToken` accepted without checking `aud` or `iss` — verify `apple-signin-auth` validation options include `audience: YOUR_BUNDLE_ID`
- [ ] **Backend Google verification:** `idToken` accepted without backend call — verify `google-auth-library` `verifyIdToken()` is called with correct `audience`
- [ ] **Account collision:** Two accounts created when same email used with email/password then Google — verify upsert strategy checks by email OR provider ID
- [ ] **EAS Build:** `google-services.json` in `.gitignore` — verify it is committed

---

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Apple email-null on 2nd login | MEDIUM | Add `appleId` lookup path to backend, migrate existing Apple users to have `appleId` populated |
| Google DEVELOPER_ERROR in production build | LOW | Add correct SHA-1 to Google Cloud Console — takes effect immediately, no rebuild required |
| JWT stored in AsyncStorage (wrong storage) | LOW | Add `expo-secure-store`, migrate token on next app open (read from AsyncStorage, write to SecureStore, delete from AsyncStorage) |
| Account collision discovered post-launch | HIGH | Data migration to merge duplicate user documents; complex — design the upsert schema correctly upfront |
| Apple nonce verification skipped | LOW | Add nonce parameter to `signInAsync` call and backend verification — existing tokens remain valid |
| No 401 interceptor, users stranded on expired sessions | LOW | Add Axios interceptor — immediate fix, no data migration needed |
| EAS build fails (google-services.json missing) | LOW | Remove from `.gitignore`, commit file, rebuild |
| NestJS circular dependency on AuthModule + UserModule | MEDIUM | Restructure module imports using the pattern described in Pitfall 11 — may require refactoring service injection |

---

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Apple email null on 2nd login | Auth phase — Apple endpoint implementation | Test by revoking and re-granting Apple Sign-In permission; second login must succeed |
| Apple iOS-only button on Android | Auth phase — login screen UI | Run Android build; confirm Apple button is absent with no layout gap |
| Apple `isAvailableAsync` check | Auth phase — login screen UI | Run in Expo Go or Simulator; confirm no crash, Apple button hidden |
| Apple nonce raw vs hashed | Auth phase — Apple backend endpoint | Send a captured `identityToken` with a tampered nonce; backend must reject it |
| Apple identity token backend verification | Auth phase — `POST /auth/apple` | Confirm `aud` and `iss` are validated; a token with wrong audience must be rejected |
| Google DEVELOPER_ERROR / SHA-1 | Auth phase — Google Android integration | Test Google Sign-In in EAS development build on real Android device before final build |
| Google `webClientId` type | Auth phase — `GoogleSignin.configure()` | Confirm `idToken` is non-null after sign-in |
| `google-services.json` not committed | Auth phase — EAS build setup | Run `eas build --platform android` from a clean git clone and confirm it succeeds |
| JWT hydration flash | Auth phase — auth context + navigation | Test cold start on device; no login screen flash for authenticated user |
| JWT 401 silent failure | Auth phase — Axios client setup | Manually expire a token; confirm app redirects to login, not to blank screen |
| SecureStore key naming | Auth phase — token storage implementation | Run on Android device; confirm token saves and reads correctly |
| Account collision | Auth phase — all three auth endpoints | Create account with email/password, then sign in with Google using same email; confirm one account, not two |
| NestJS circular dependency | Auth phase — AuthModule scaffolding | `npm run start:dev` must show no circular dependency warnings |
| JWT secret strength | Auth phase — environment setup | Confirm `JWT_SECRET` in production env is at least 32 random chars |

---

## Sources

| Topic | Confidence | Source |
|-------|------------|--------|
| Apple email/name only on first login | HIGH | Apple Developer Documentation: Sign In with Apple REST API |
| Apple iOS-only, no Android support | HIGH | Expo `expo-apple-authentication` docs (explicitly stated) |
| Apple nonce: hash sent to Apple, raw to backend | HIGH | React Native Apple Authentication library docs + SHA256 nonce issue thread |
| Apple identity token `aud`/`iss` verification | HIGH | Apple Developer: Verifying a User |
| Google DEVELOPER_ERROR (code 10) = SHA-1 mismatch | HIGH | React Native Google Sign-In troubleshooting docs, confirmed by multiple GitHub issues |
| Google `webClientId` must be WEB type for idToken | HIGH | React Native Google Sign-In docs (issue #263, issue #1216) |
| `google-services.json` EAS build failure | HIGH | Multiple eas-cli GitHub issues (228, 1821, 2141, 3184) |
| JWT hydration flash / SplashScreen pattern | HIGH | Expo Router authentication docs |
| Axios interceptor for 401 handling | HIGH | Community pattern, Expo + NestJS auth guides |
| SecureStore 2048-byte limit | MEDIUM | expo-secure-store GitHub issue #6231 + Expo forums |
| Account collision multi-provider upsert | MEDIUM | NestJS multi-provider OAuth2 guides (2024-2025) |
| CORS irrelevant for native clients | HIGH | MDN CORS spec — Origin header not sent by native HTTP clients |
| Atlas M0 connection limit | HIGH | MongoDB Atlas documentation |

---

*Pitfalls research for: Adding auth (email/password + Google OAuth + Apple OAuth + JWT) to React Native Expo + NestJS + MongoDB*
*Researched: 2026-04-07*

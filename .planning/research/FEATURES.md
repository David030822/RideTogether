# Feature Research

**Domain:** Mobile app authentication — email/password, Google Sign-In, Apple Sign-In, JWT session, logout (React Native / Expo + NestJS)
**Researched:** 2026-04-07
**Confidence:** HIGH for table stakes (verified against Expo official docs, Apple/Google guidelines, industry-standard mobile UX patterns); MEDIUM for differentiators (cross-checked against multiple community sources); LOW items individually flagged.

---

## Scope of This Research

This file covers auth-specific feature UX for v1.1 of RideTogether. The existing `FEATURES.md` (overwritten here) covered the full app. Auth is the next milestone, so this file focuses narrowly on:

- What screens / flows are required
- Table stakes vs differentiators vs anti-features for auth UX
- Mobile-specific patterns (session persistence, navigation guard, loading states)
- Dependencies on the existing Expo + NestJS scaffold

---

## Feature Landscape

### Table Stakes (Users Expect These)

Features users of any mobile app with social login assume exist. Missing = product feels broken or unprofessional.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Email + password registration form | Every app supports it; minimum viable fallback when social login fails | LOW | Fields: name, email, password, confirm password. Inline validation. Submit calls `POST /auth/register`. |
| Email + password login form | Paired with registration; expected on every auth screen | LOW | Fields: email, password. Toggle password visibility. Calls `POST /auth/login`. |
| "Sign in with Google" button | Standard social auth; cyclists expect it; removes password friction | MEDIUM | Requires `@react-native-google-signin/google-signin`. Custom native module — cannot use Expo Go; needs dev build. |
| "Sign in with Apple" button | Required for iOS App Store compliance if any third-party OAuth is offered; Apple updated guidelines Jan 2024 but apps with Google OAuth still need a privacy-respecting equivalent | MEDIUM | `expo-apple-authentication`. iOS-only. Must be rendered only on iOS. |
| JWT session persists across app restarts | Users do not expect to log in every time they open an app | LOW | Store JWT in `expo-secure-store`, not `AsyncStorage`. Restore on app launch via `AuthContext`. |
| Auth-aware navigation guard | Unauthenticated users must not reach protected screens; authenticated users must not reach login | MEDIUM | Expo Router `Stack.Protected` (introduced in Router v5). Gate `(app)` group behind `guard={!!session}`. |
| Splash / loading screen during token restore | Without this, users see a flash of the login screen before being redirected | LOW | `SplashScreen.preventAutoHideAsync()` until `isLoading` resolves in `AuthContext`. |
| Logout | Clear JWT, clear auth context, redirect to login | LOW | `expo-secure-store` delete + set session to null. Navigation auto-redirects via `Stack.Protected`. |
| Error feedback on failed login / register | Users must know why a form submission failed | LOW | Inline error message below the field or below the submit button. Never an alert dialog for form errors. |
| Password visibility toggle | Typing a password on mobile is error-prone; toggle is standard practice | LOW | Eye icon in password field. No additional library needed — single state boolean. |

### Differentiators (Competitive Advantage)

Features not expected but that lift the perceived quality of the auth experience.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Persist last-used auth method indicator | "Continue with Google" as the primary CTA after first login removes re-discovery friction | LOW | Store last method in `expo-secure-store` (e.g. `lastAuthMethod: 'google'`). Re-order buttons on next visit. |
| Auth provider badge on profile | Shows user which account they signed in with (Google icon, Apple icon, or email icon); builds trust | LOW | Already planned in FEATURES.md profile layout. Single icon, zero backend work. |
| "Continue as [Name]" prompt on return visits | If a valid token exists but is about to expire, show the user's name on the login screen rather than a blank form | MEDIUM | Requires decoding the stored JWT (not verifying — just reading the `name` claim) before re-auth. |
| Graceful expired-token handling | Rather than dumping user to login with no explanation, show "Your session expired. Please sign in again." | LOW | Catch 401 responses in the Axios interceptor; set a `sessionExpired` flag before clearing token. |

### Anti-Features (Commonly Requested, Often Problematic)

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Biometric authentication (Face ID / Touch ID) | Modern UX expectation; "no passwords" trend | Requires `expo-local-authentication`; biometrics unlock locally-stored refresh token — needs a refresh token rotation strategy on the backend. For a 6-week MVP with a demo deadline, the failure modes (biometrics disabled, device not enrolled, token expiry) add non-trivial edge cases. | JWT in `expo-secure-store` already survives app restarts. Add biometrics in v2 once session model is stable. |
| "Remember me" checkbox | Seen on web auth forms | On mobile, "remember me" is the default expectation — users never expect to re-login just because they closed the app. A checkbox adds confusion (what does NOT checking it do? Delete the token immediately?). | Store JWT always. Implement session expiry via JWT `exp` claim on the backend instead. |
| Email verification on registration | Security best practice for production apps | Requires an email service (Sendgrid, Resend, SES), adds a verification step that blocks the user before they can use the app, and adds backend complexity (email tokens, verification endpoint). Not needed for a demo where the entire user base is controlled. | Skip for MVP. Add a `verified` flag to the User schema as a no-op placeholder. |
| Forgot password / password reset | Users expect it for production apps | Requires an email service, a reset token with expiry, a backend endpoint, and a mobile reset screen. Out-of-scope for a 6-week MVP where demo accounts are pre-created. | Out of scope. Document in PROJECT.md. If asked during demo, say "Out of scope for v1 — email verification flow is v2." |
| Phone number / OTP authentication | Growing in popularity | Requires Twilio or Firebase Phone Auth; adds another third-party dependency and a phone-verification UX step. Not aligned with the cycling community target demographic. | Email + Google + Apple covers the full target audience. |
| Auto-logout after inactivity timeout | Security hygiene in banking/health apps | Inappropriate for a cycling app — users frequently pause between checking the app while on a ride. Forced logout creates frustration with zero security benefit for this domain. | Rely on JWT expiry (`exp` claim). Set a reasonable TTL (e.g. 30 days). |
| Firebase Auth as auth provider | Saves backend auth implementation | Adds a Firebase SDK dependency to both mobile and backend, contradicts the "no Firebase dependency" architectural decision already made (PROJECT.md Key Decisions), and fragments the auth model away from the NestJS backend. | Custom JWT on NestJS. The backend issues and validates all tokens. |

---

## Feature Dependencies

```
expo-secure-store (token persistence)
    └──required by──> AuthContext (session state)
                          └──required by──> Stack.Protected (navigation guard)
                                                └──required by──> All (app) screens

@react-native-google-signin/google-signin (native module)
    └──required by──> Google Sign-In button
                          └──requires dev build──> Cannot use Expo Go

expo-apple-authentication (built-in config plugin)
    └──required by──> Apple Sign-In button
                          └──iOS only──> Conditional render on Android

NestJS AuthModule (POST /auth/register, POST /auth/login)
    └──required by──> Email registration + login forms

NestJS Google token verification (POST /auth/google)
    └──required by──> Google Sign-In flow
    └──verifies──> Google ID token (not OAuth callback — mobile-first flow)

NestJS Apple token verification (POST /auth/apple)
    └──required by──> Apple Sign-In flow
    └──verifies──> Apple identity token (JWT from Apple)

Expo Router Stack.Protected (Router v5+)
    └──required by──> Auth-aware navigation guard
    └──depends on──> AuthContext session value
```

### Dependency Notes

- **Google Sign-In requires a dev build:** `@react-native-google-signin/google-signin` contains native code. Expo Go cannot run it. An EAS development build or local `npx expo run:ios` / `npx expo run:android` is required from the start of auth development. Plan for this — it affects local dev setup.
- **Apple Sign-In is iOS-only by design:** Render the Apple button conditionally (`Platform.OS === 'ios'`). Android users will see Google + email only. This is correct behavior, not a bug.
- **Backend verification model (no OAuth callback):** The mobile client gets the OAuth token directly from Google/Apple, then sends it to `POST /auth/google` or `POST /auth/apple`. The backend verifies the token against Google/Apple public keys and issues its own JWT. No OAuth redirect callback server is needed. This is the standard mobile OAuth pattern and matches the PROJECT.md architectural decision.
- **Apple email/name one-time exposure:** Apple only returns the user's email and full name on the very first sign-in. The backend must persist this on first auth. Subsequent sign-ins will not contain `email` or `fullName` in the credential object. This is a critical implementation note, not an optional concern.
- **Expo Router Stack.Protected requires Router v5:** Confirm the project's Expo Router version in `mobile/package.json`. If it is on v4, the `Stack.Protected` API does not exist and the guard must be implemented via a `useEffect` redirect pattern instead.

---

## Screen / Flow Inventory

These are the screens and flows that must exist for auth to be complete.

### Required Screens

| Screen | Route | Purpose | Notes |
|--------|-------|---------|-------|
| Login | `/login` or `/(auth)/login` | Entry point for returning users | Email + password form, Google button, Apple button (iOS), "Don't have an account? Register" link |
| Register | `/register` or `/(auth)/register` | New account creation | Name, email, password, confirm password. Google + Apple buttons (same as login — single-tap social register) |
| Loading / Splash | Handled by `SplashScreen` | Show while token is being restored from SecureStore | Not a real screen; use `SplashScreen.preventAutoHideAsync()` pattern |

### Required Navigation Behaviors

| Behavior | Trigger | Expected Result |
|----------|---------|-----------------|
| Unauthenticated user opens app | No token in SecureStore | Redirect to `/login` |
| Authenticated user opens app | Valid token in SecureStore | Skip login, go to `/(app)/` (discovery screen) |
| Successful login / register | JWT received from backend | Store in SecureStore, set session, navigate to `/(app)/` |
| User taps logout | Profile screen | Clear SecureStore, clear session, navigate to `/login` |
| 401 response from any protected API call | Token expired or invalid | Clear token, set `sessionExpired: true`, navigate to `/login` with "Session expired" message |
| Authenticated user navigates to `/login` | Direct navigation attempt | Redirect to `/(app)/` — already logged in |

### Not Required for This Milestone

| Screen | Why Deferred |
|--------|-------------|
| Forgot password / reset | Requires email service — out of scope |
| Email verification | Requires email service — out of scope |
| Account deletion | GDPR concern but out of scope for MVP; add placeholder in profile settings v2 |
| Profile edit | Not needed for auth milestone; covered in a later phase |

---

## MVP Definition

### Launch With (v1.1 — this milestone)

- [ ] Email + password registration — backend endpoint + mobile form
- [ ] Email + password login — backend endpoint + mobile form
- [ ] Google Sign-In — mobile native flow + backend token verification
- [ ] Apple Sign-In (iOS) — mobile native flow + backend token verification
- [ ] JWT issued by backend, stored in `expo-secure-store`
- [ ] Session restored on app launch (no re-login on restart)
- [ ] Auth-aware navigation guard (`Stack.Protected` or equivalent)
- [ ] Logout — clears token + redirects to login
- [ ] Loading state during token restore (splash screen held open)
- [ ] Error feedback on failed login / register

### Add After Validation (v1.x)

- [ ] "Continue as [Name]" prompt on return visits — improves re-auth UX, needs token-decode logic
- [ ] Graceful expired-token message on 401 interception — currently just redirects to login silently
- [ ] Auth provider badge on profile screen — low effort, high polish

### Future Consideration (v2+)

- [ ] Biometric unlock (Face ID / Touch ID) — requires refresh token rotation strategy
- [ ] Forgot password / email reset — requires email service integration
- [ ] Email verification on registration — requires email service integration
- [ ] Account deletion flow — GDPR compliance

---

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Email/password register + login | HIGH | LOW | P1 |
| JWT session persistence (expo-secure-store) | HIGH | LOW | P1 |
| Auth navigation guard (Stack.Protected) | HIGH | LOW | P1 |
| Splash/loading state during token restore | HIGH | LOW | P1 |
| Logout | HIGH | LOW | P1 |
| Google Sign-In | HIGH | MEDIUM | P1 |
| Apple Sign-In (iOS) | HIGH | MEDIUM | P1 |
| Error feedback on forms | HIGH | LOW | P1 |
| Password visibility toggle | MEDIUM | LOW | P1 |
| Graceful 401 expired-session message | MEDIUM | LOW | P2 |
| Auth provider badge on profile | LOW | LOW | P2 |
| "Continue as [Name]" prompt | LOW | MEDIUM | P3 |
| Biometric authentication | MEDIUM | HIGH | P3 (v2) |
| Forgot password flow | HIGH | HIGH | P3 (v2) |

**Priority key:**
- P1: Must have for v1.1 launch
- P2: Should have, add when core is done
- P3: Nice to have / future milestone

---

## Mobile-Specific UX Patterns

### Loading States

- Hold the native splash screen open (`SplashScreen.preventAutoHideAsync()`) while `AuthContext` checks for a stored token. This is the correct Expo pattern. Do not show a custom spinner screen — it introduces a white-flash before it mounts.
- Only call `SplashScreen.hideAsync()` once `isLoading === false` in the auth context.
- Show a spinner inside the login/register form only during API calls (after the user taps submit). The spinner should replace the button label, not float above the form.

### Session Persistence

- Use `expo-secure-store` for JWT storage. It uses iOS Keychain and Android Keystore — hardware-backed encryption. `AsyncStorage` is plaintext and must never store tokens.
- Key name recommendation: `ridetogether_jwt` (namespaced to avoid collisions).
- On app launch: `SecureStore.getItemAsync('ridetogether_jwt')` → if present, set as session → navigate to app. If absent, navigate to login.
- The stored JWT should be sent as `Authorization: Bearer <token>` on every authenticated API call. Wire this in an Axios request interceptor, not in every individual API call.

### Navigation Guard Pattern (Expo Router v5)

```
app/
  (auth)/
    login.tsx
    register.tsx
  (app)/
    _layout.tsx   ← Stack.Protected guard={!!session} goes here
    index.tsx     ← discovery screen
    ...
  _layout.tsx     ← Root layout: SessionProvider wraps everything
```

`Stack.Protected` redirects unauthenticated users to `/(auth)/login` automatically. When `session` changes from null to a value, the redirect resolves and the user lands in `/(app)/`.

### Google Sign-In Flow (Mobile-First, No OAuth Callback)

1. User taps "Sign in with Google"
2. `@react-native-google-signin/google-signin` opens native Google sign-in sheet
3. On success, mobile receives a Google `idToken`
4. Mobile sends `POST /auth/google { idToken }` to the NestJS backend
5. Backend verifies the `idToken` against Google's public keys (using `google-auth-library`)
6. Backend finds or creates the user record, issues its own JWT
7. Mobile stores the JWT in `expo-secure-store`

No OAuth redirect callback URL is needed. The backend never redirects — it only verifies and responds with a JWT.

### Apple Sign-In Flow (iOS Only)

1. User taps "Sign in with Apple" (only shown on `Platform.OS === 'ios'`)
2. `expo-apple-authentication` opens native Apple sheet
3. On success, mobile receives `identityToken` (a JWT from Apple) and optionally `email` + `fullName` (first sign-in only)
4. Mobile sends `POST /auth/apple { identityToken, email?, fullName? }` to the NestJS backend
5. Backend verifies the Apple JWT against Apple's public keys (using `apple-signin-auth` or `jsonwebtoken` with Apple's JWKS endpoint)
6. Backend persists `email` and `fullName` if present (they will not come again after first sign-in)
7. Backend issues its own JWT; mobile stores it in `expo-secure-store`

---

## Existing Scaffold Dependencies

These are the Expo + NestJS foundation items from v1.0 that auth implementation depends on or must integrate with.

| Existing Item | Auth Dependency |
|---------------|-----------------|
| Expo Router (mobile scaffold) | Navigation guard uses `Stack.Protected`; route structure must create `(auth)/` and `(app)/` groups |
| `app.json` / Expo config | Google Sign-In and Apple Sign-In both require `app.json` config plugin entries and a new dev build — cannot use existing Expo Go development workflow |
| NestJS `AppModule` | `AuthModule` will be added to imports; `ConfigModule` already configured for env vars |
| MongoDB Atlas + Mongoose schemas | `UserSchema` must be added (or extended from the existing schema stub); `AuthModule` depends on `UserModule` for user lookup and creation |
| `MONGODB_URI` + `JWT_SECRET` env vars | JWT_SECRET already specified in `CLAUDE.md`; Google and Apple client IDs/secrets will need to be added to `.env` and `ConfigService` |
| EAS build configuration | Google Sign-In requires native modules; an EAS dev build (or local `npx expo run`) replaces Expo Go for all auth development from this phase forward |

---

## Sources

- [Expo Authentication Overview](https://docs.expo.dev/develop/authentication/) — HIGH confidence, official docs
- [Expo Apple Authentication](https://docs.expo.dev/versions/latest/sdk/apple-authentication/) — HIGH confidence, official docs
- [Expo Google Authentication Guide](https://docs.expo.dev/guides/google-authentication/) — HIGH confidence, official docs
- [Expo Router Protected Routes](https://docs.expo.dev/router/advanced/protected/) — HIGH confidence, official docs
- [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/) — HIGH confidence, official docs
- [Apple Sign-In requirement change (Jan 2024)](https://9to5mac.com/2024/01/27/sign-in-with-apple-rules-app-store/) — MEDIUM confidence, verified against multiple community sources
- [Native vs. Browser OAuth in Expo — Clerk](https://clerk.com/articles/native-vs-browser-oauth-in-expo-a-decision-guide-for-social-login) — MEDIUM confidence, vendor perspective but technically accurate
- [Apple Sign-In one-time email exposure](https://medium.com/@meszmate/apple-sign-in-with-expo-golang-complete-2025-guide-to-server-side-oauth-jwt-validation-and-01677dc27e08) — MEDIUM confidence, consistent with Apple's official documentation behavior
- [NestJS Passport JWT + OAuth strategies](https://docs.nestjs.com/security/authentication) — HIGH confidence, official NestJS docs

---

*Feature research for: RideTogether v1.1 Authentication*
*Researched: 2026-04-07*

# Project Research Summary

**Project:** RideTogether — v1.1 Authentication and Social Login
**Domain:** Mobile app authentication (React Native / Expo + NestJS + MongoDB)
**Researched:** 2026-04-07
**Confidence:** HIGH

## Executive Summary

RideTogether v1.1 adds a complete authentication system onto the v1.0 NestJS + Expo scaffold: email/password, Google Sign-In, and Apple Sign-In, unified under a JWT-based session model. The recommended approach is the mobile-first token verification pattern — the mobile client gets the OAuth token directly from Google/Apple and posts it to NestJS for verification, rather than using server-side OAuth callback redirects. This is the only viable pattern for a managed Expo app and means no OAuth callback server is needed. NestJS handles all token issuance; the mobile side stores the resulting JWT in `expo-secure-store`.

The stack research uncovered a blocking prerequisite: the existing backend is in a broken peer dependency state with `@nestjs/common` v7 installed alongside `@nestjs/mongoose` v11 and `@nestjs/config` v4, both of which require v10+. The NestJS core must be upgraded to v10 before any auth packages can be added. On the mobile side, `expo-auth-session`'s Google OAuth support is confirmed broken as of SDK 53; `@react-native-google-signin/google-signin` (the officially recommended replacement) requires native code and therefore a development build — Expo Go cannot be used from this milestone forward. All other required mobile packages (`expo-apple-authentication`, `expo-secure-store`, `expo-crypto`) are already installed.

The highest-risk area is Apple Sign-In, which has several non-negotiable implementation requirements: Apple sends email and name only on the first authorization ever, so the backend must store them immediately and look up returning users by stable provider ID rather than email. A nonce must be generated on the client, SHA-256 hashed before sending to Apple, and verified on the backend. Google Sign-In on Android requires all three SHA-1 fingerprints (debug, EAS keystore, and Expo Go) registered as separate Android OAuth clients in Google Cloud Console. Both of these failure modes are silent and only surface after the initial happy-path test passes — they must be handled proactively during implementation.

---

## Key Findings

### Recommended Stack

The backend requires upgrading NestJS core from v7 to v10 as a prerequisite step. Once on v10, the auth packages slot in cleanly: `@nestjs/jwt` (10.2.0) and `@nestjs/passport` (10.0.3) for NestJS integration, `passport` + `passport-jwt` for JWT bearer validation, `bcrypt` for password hashing, `google-auth-library` for Google token verification, and `apple-signin-auth` for Apple token verification. On the mobile side, the only new package is `@react-native-google-signin/google-signin` (v14.x, Expo SDK 54 compatible). A new EAS development build is required after adding this native module.

**Core new technologies:**
- `@nestjs/jwt` + `@nestjs/passport`: NestJS-native JWT and Passport integration — official modules reduce boilerplate vs raw `jsonwebtoken` + custom middleware
- `passport-jwt`: Validates Bearer tokens on protected routes via NestJS DI-friendly strategy pattern
- `bcrypt`: Native C++ bindings; faster and correct for a Node backend (not `bcryptjs`)
- `google-auth-library`: Official Google library for `verifyIdToken()` — handles dynamic certificate rotation; `jsonwebtoken` cannot verify Google tokens
- `apple-signin-auth`: Handles Apple JWKS rotation and JWT verification — manual key fetching is error-prone and must not be attempted
- `@react-native-google-signin/google-signin`: Required native library replacing the broken `expo-auth-session` Google support in SDK 53+

**Prerequisite upgrade (blocking):**
- `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`, `@nestjs/testing`: v7 → v10.4.22
- TypeScript: `^4.0.5` → `^5.0.0` (NestJS 10 requirement)
- `google-auth-library` v9 requires Node 18+; v8 API is identical and supports Node 16 — verify Railway/Render runtime before pinning

**What NOT to add:** `passport-google-oauth20` / `passport-apple` (server-side callback pattern, wrong for mobile), `firebase-admin` (heavyweight), `AsyncStorage` for tokens (plaintext), `express-session` (contradicts JWT design), `@nestjs/common` v11 (unnecessary risk).

### Expected Features

**Must have (table stakes — P1):**
- Email + password registration and login — minimum viable fallback
- "Sign in with Google" native button — highest conversion driver; removes password friction
- "Sign in with Apple" button (iOS only) — App Store compliance requirement when any third-party OAuth is offered
- JWT session persists across app restarts via `expo-secure-store`
- Auth-aware navigation guard (`Stack.Protected` — confirmed available in Expo Router SDK 53+, used in this project's SDK 54)
- Splash screen held open during token restoration — prevents flash of wrong screen
- Logout with token clear and redirect
- Error feedback on failed login/register
- Password visibility toggle

**Should have (P2, add after core is working):**
- Graceful expired-token message on 401 interception via Axios response interceptor
- Auth provider badge on profile screen

**Defer to v2+:**
- Biometric authentication — requires refresh token rotation strategy
- Forgot password / email reset — requires email service integration
- Email verification on registration — requires email service
- Account deletion flow

**Anti-features to avoid:** "Remember me" checkbox (mobile always remembers by default), auto-logout on inactivity (wrong domain — cyclists pause between checks), Firebase Auth (contradicts PROJECT.md architectural decision).

**Critical Apple note:** Apple email and name are sent only once — on initial authorization. The backend must persist them immediately on first login and find returning users by stable provider ID. This is non-negotiable.

### Architecture Approach

The auth architecture follows a clean layered design. `UsersModule` exports `UsersService` (user CRUD + `findOrCreateOAuth` upsert); `AuthModule` imports `UsersModule` and owns all auth logic (validation, token verification, JWT issuance). Controllers in other modules apply `JwtAuthGuard` as a decorator without importing `AuthModule` directly — this breaks the circular dependency that would otherwise form. On the mobile side, `SessionProvider` wraps the root layout and owns token persistence via `SecureStore`; Axios interceptors attach the Bearer token on every request and route 401s to `signOut` via a callback registered at app init (not via React context, to avoid circular dependency between the API client and auth context).

**Major components:**
1. `UsersModule` (backend) — User schema with composite `(provider, providerId)` index, `findOrCreateOAuth` multi-provider upsert
2. `AuthModule` (backend) — `LocalStrategy`, `JwtStrategy`, `AuthService`, `AuthController` (POST /auth/register, /auth/login, /auth/google, /auth/apple, GET /auth/me)
3. `SessionProvider` (mobile) — `SecureStore` token persistence, `signIn`/`signOut` API, `isLoading` state for splash screen gating
4. Axios client interceptors (mobile) — request interceptor attaches JWT; response interceptor handles 401 via `_onUnauthorized` callback
5. `Stack.Protected` in root layout (mobile) — declarative auth-gated routing based on `!!token` from `SessionProvider`

**User schema:** Single document with `email` (unique), `passwordHash` (null for OAuth users), `name`, `provider` enum, `providerId` (stable OAuth ID). Composite index on `(provider, providerId)` is required for Apple returning user lookup. `findOrCreateOAuth` checks by `(provider, providerId)` first, then by `email` (account linking), then creates.

### Critical Pitfalls

1. **Apple email is null after first login** — Design the User schema and `POST /auth/apple` endpoint around `(provider, providerId)` as the primary lookup key from the start. Persist email and name immediately on first login. Test by revoking app in iOS Settings → Apple ID → Apps Using Apple ID and re-authorizing. Cannot be patched after users exist.

2. **Apple nonce: hash sent to Apple, raw sent to backend** — Generate raw nonce on mobile, SHA-256 hash it (`expo-crypto`), send hash to `signInAsync`. Send raw nonce + `identityToken` to backend. Backend re-hashes raw nonce and compares to token's `nonce` claim. Skipping nonce verification is a replay attack vector and a 10-line fix — no excuse to skip it.

3. **Google Sign-In Android DEVELOPER_ERROR (code 10) = SHA-1 mismatch** — Register all three SHA-1 fingerprints in Google Cloud Console as separate Android OAuth clients: local debug keystore, EAS managed keystore (`eas credentials`), and Expo Go. `webClientId` in `GoogleSignin.configure()` must be the WEB type client ID — only this causes `idToken` to be included in the result.

4. **JWT hydration flash on cold start** — Call `SplashScreen.preventAutoHideAsync()` at module level. Return `null` from the root navigator while `isLoading` is true in `SessionProvider`. Only hide splash after `SecureStore.getItemAsync` resolves. The `Stack.Protected` pattern handles this declaratively — do not add imperative `useEffect` redirects.

5. **NestJS circular dependency between AuthModule and UsersModule** — `UsersModule` exports `UsersService`; `AuthModule` imports `UsersModule`. Route controllers apply `@UseGuards(JwtAuthGuard)` as decorators without importing `AuthModule`. Never have `UsersModule` import `AuthModule`. Follow this structure from the initial scaffold.

6. **Multi-provider account collision** — Upsert by `$or: [{ email }, { providerId }]` in all three auth paths. Email/password user then Google Sign-In with same email must produce one account. Design `findOrCreateOAuth` upfront — migrating duplicate documents post-launch is a data migration.

7. **`google-services.json` not committed causes EAS Build failure** — This file contains only client IDs, not secrets. Commit it. Reference it in `app.json` under `expo.android.googleServicesFile`. The most common cause of EAS prebuild failures for Google Sign-In.

---

## Implications for Roadmap

### Phase 1: NestJS Upgrade + Backend Auth Foundation
**Rationale:** The v7 peer dependency mismatch blocks all auth packages. This must be resolved before a single auth package can be installed. Email/password endpoints can be tested with curl before any mobile work begins.
**Delivers:** Working `POST /auth/register`, `POST /auth/login`, `GET /auth/me`; `JwtAuthGuard` applicable to any NestJS route; User schema with multi-provider upsert baked in.
**Addresses:** Email + password registration and login (P1); JWT issuance and validation foundation.
**Avoids:** NestJS circular dependency (establish UsersModule → AuthModule direction from the start); account collision (design `findOrCreateOAuth` and composite index before any OAuth endpoint is added).

### Phase 2: Backend OAuth Endpoints (Google + Apple)
**Rationale:** Extends Phase 1's AuthModule. Both endpoints share the same `findOrCreateOAuth` upsert logic. Building both backend endpoints before any mobile OAuth work ensures the Apple email-null case and nonce verification are implemented before being called from mobile — not retrofitted after a broken integration is discovered.
**Delivers:** `POST /auth/google` (verifies Google `idToken` via `google-auth-library`) and `POST /auth/apple` (verifies Apple `identityToken` via `apple-signin-auth` with nonce verification). Both return an app-scoped JWT.
**Avoids:** Apple email-null on returning logins; Apple nonce hash confusion; Google audience verification bypass.

### Phase 3: Mobile Auth Foundation (SessionProvider + Navigation Guard)
**Rationale:** All mobile auth screens depend on `SessionProvider`. The Axios interceptors must exist before any authenticated screen is built. The splash screen anti-flash pattern must be in place before any screen renders — it cannot be added after the fact without flickering.
**Delivers:** `SessionProvider` with `SecureStore`-backed token persistence; root layout `Stack.Protected` guard; Axios request + response interceptors; `src/api/auth.api.ts` with typed auth endpoint methods.
**Avoids:** JWT hydration flash (SplashScreen held during `isLoading`); JWT in AsyncStorage; `expo-secure-store` key naming violations.

### Phase 4: Mobile Login + Register Screens (Email/Password)
**Rationale:** Login and register screens can be built and fully tested using only email/password endpoints (Phase 1) and SessionProvider (Phase 3). Social login buttons are added as a layer in Phase 5, keeping the mobile round-trip verifiable before native dependencies are introduced.
**Delivers:** Implemented `app/(auth)/login.tsx` and `app/(auth)/register.tsx` with `react-hook-form` + `zod` validation, error display, password visibility toggle, and session integration.
**Avoids:** Alert dialogs for form errors (inline messages only); "Remember me" checkbox.

### Phase 5: Mobile Google Sign-In Integration
**Rationale:** Requires native code and an EAS development build. Building after email/password flow is confirmed working validates auth plumbing before adding native complexity. SHA-1 fingerprint setup must happen here — plan for two EAS build cycles (first build to retrieve EAS keystore SHA-1, second build after registering it).
**Delivers:** Google Sign-In button on login/register screens, `app.json` config plugin, `google-services.json` committed to repo, EAS development build with working Google Sign-In on Android.
**Avoids:** `DEVELOPER_ERROR` code 10 (all three SHA-1 fingerprints registered); `idToken` null (WEB client ID used as `webClientId`); `google-services.json` missing from EAS Build.

### Phase 6: Mobile Apple Sign-In Integration (iOS)
**Rationale:** iOS-only, requires physical device with provisioned development build and Apple Developer account configuration. Comes last because it has the most external dependencies. `expo-apple-authentication` is already installed — no new package needed.
**Delivers:** Apple Sign-In button (iOS only, gated behind `Platform.OS === 'ios'` + `isAvailableAsync()`), nonce generation and hashing, `POST /auth/apple` call with identity token + raw nonce.
**Avoids:** Apple button rendering on Android (platform gate); crash in Expo Go/Simulator (availability check); Apple nonce hash confusion.

---

### Phase Ordering Rationale

- Backend before mobile: email/password backend enables full mobile round-trip before any OAuth work begins.
- NestJS upgrade before auth packages: v7 peer dep conflict is blocking — no auth package installs cleanly without resolving it first.
- `UsersModule` before `AuthModule`: NestJS DI requires dependencies instantiated before consumers; module order mirrors the dependency graph.
- `SessionProvider` before screens: React context must exist before components consume it; interceptors wired before screens prevents ad hoc token handling.
- Email/password screens before social login: validates full auth round-trip without native module complexity.
- Google before Apple: Android-first target; Apple requires physical iOS device and Apple Developer account setup — higher friction, rightfully last.

### Research Flags

Phases likely needing verification at planning time:

- **Phase 2 (Apple backend):** `apple-signin-auth` is community-maintained. Verify active maintenance at planning time. If lapsed, `jwks-rsa` + manual JWT verification is the documented fallback.
- **Phase 5 (Google Android):** Google Cloud Console UI changes periodically. Verify current SHA-1 registration steps and `google-services.json` download flow against current Console UI at implementation time.
- **Phase 6 (Apple iOS):** Requires Apple Developer account with Sign In with Apple capability provisioned for the bundle ID. Confirm account access before scheduling this phase. For an Android-first MVP demo, this phase can be deferred if access is unavailable.

Phases with standard, well-documented patterns (skip research-phase):

- **Phase 1 (NestJS upgrade + email/password):** Standard NestJS Passport/JWT pattern; official docs authoritative; upgrade path documented in STACK.md with exact versions and breaking changes.
- **Phase 3 (SessionProvider + interceptors):** Official Expo Router authentication docs show this exact pattern. Widely established in the community.
- **Phase 4 (Login/register screens):** Standard `react-hook-form` + `zod` pattern; both packages already installed.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Verified against npm registry (live 2026-04-07), official Expo docs, official NestJS release notes. NestJS v7 peer dep mismatch confirmed by cross-checking `package.json` against npm registry peer dep requirements. Google OAuth breakage confirmed by Expo maintainer statement. |
| Features | HIGH | Table stakes verified against Expo official docs, Apple/Google developer guidelines, and established mobile UX patterns. Anti-features grounded in clear domain rationale. |
| Architecture | HIGH | Patterns verified against official NestJS, Expo Router, Google Auth Library, and Apple Authentication docs. `Stack.Protected` confirmed available in SDK 53+ (this project uses SDK 54). |
| Pitfalls | HIGH | Apple email-once behavior from Apple Developer docs. Google SHA-1 requirement from react-native-google-signin official troubleshooting. EAS Build `google-services.json` failure from multiple eas-cli GitHub issues with issue numbers. JWT flash pattern from official Expo Router auth docs. |

**Overall confidence:** HIGH

### Gaps to Address

- **`google-auth-library` Node version:** v9 requires Node 18+; v8 works on Node 16 with identical API. Verify Railway/Render runtime version before pinning. Documented in STACK.md — resolve before Phase 2 backend implementation.

- **Expo Router version:** ARCHITECTURE.md assumes `Stack.Protected` (Router v5, SDK 53+). Verify installed `expo-router` version in `mobile/package.json` before Phase 3. If on Router v4, use `useEffect` redirect pattern instead.

- **Apple Developer account access:** Required for Phase 6. Confirm access and Sign In with Apple capability provisioned for the bundle ID before scheduling Phase 6. Phase 6 can be deferred for an Android-first demo if access is unavailable.

- **EAS keystore SHA-1 requires first build:** The SHA-1 fingerprint for the EAS managed keystore is only available after the first `eas build`. Plan for two EAS build cycles in Phase 5 — first build to retrieve the SHA-1, then register it in Google Cloud Console, then rebuild.

---

## Sources

### Primary (HIGH confidence)
- https://docs.expo.dev/guides/google-authentication/ — Confirms `@react-native-google-signin/google-signin` as required replacement for SDK 53+
- https://docs.expo.dev/versions/latest/sdk/apple-authentication/ — iOS-only behavior, `isAvailableAsync` pattern, scope constants
- https://docs.expo.dev/router/advanced/protected/ — `Stack.Protected` guard pattern, SDK 53+ availability
- https://docs.expo.dev/versions/latest/sdk/securestore/ — Key naming restrictions, usage patterns
- https://docs.nestjs.com/security/authentication — NestJS Passport/JWT integration, strategy and guard patterns
- npm registry live queries (2026-04-07) — Peer dependency verification for all NestJS packages; version compatibility matrix
- Apple Developer Documentation: Sign In with Apple REST API — email/name one-time exposure; nonce requirements; stable `sub` identifier
- react-native-google-signin Expo setup docs — SHA-1 requirements, `webClientId` type, `DEVELOPER_ERROR` troubleshooting

### Secondary (MEDIUM confidence)
- https://github.com/a-tokyo/apple-signin-auth — JWKS handling, verification API surface
- eas-cli GitHub issues #228, #1821, #2141, #3184 — `google-services.json` EAS build failure pattern
- react-native-google-signin issues #263, #1216 — `webClientId` type requirement and `idToken` null root cause
- https://react-native-google-signin.github.io/docs/setting-up/expo — Expo managed workflow setup guide
- https://clerk.com/articles/native-vs-browser-oauth-in-expo-a-decision-guide-for-social-login — Native vs browser OAuth pattern rationale

### Tertiary (LOW confidence — verify at implementation time)
- `google-auth-library` v9 Node 18+ requirement — inferred from package.json engines field pattern; verify before pinning
- `expo-secure-store` 2048-byte value limit — community issue #6231 + Expo forums; behavior may vary by platform version

---
*Research completed: 2026-04-07*
*Ready for roadmap: yes*

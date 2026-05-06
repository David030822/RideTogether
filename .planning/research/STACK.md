# Technology Stack

**Project:** RideTogether — v1.1 Authentication (email/password, Google, Apple, JWT)
**Researched:** 2026-04-07
**Confidence:** HIGH (verified against npm registry, official Expo docs, confirmed against actual installed packages)

---

## Context: What Is Already Installed

This research covers NEW additions only. The existing scaffold (v1.0) already has:

**Backend (`backend/package.json` — actual installed versions):**
- `@nestjs/common` 7.6.18 (MISMATCH: see critical note below)
- `@nestjs/mongoose` 11.0.4 (requires `@nestjs/common ^10 || ^11`)
- `@nestjs/config` 4.0.3 (requires `@nestjs/common ^10 || ^11`)
- `mongoose` 9.4.1
- `class-validator` 0.15.1, `class-transformer` 0.5.1

**Mobile (`mobile/package.json` — actual installed):**
- Expo SDK 54.0.33, React Native 0.81.5
- `expo-auth-session` 7.0.10 (browser-based OAuth — DEPRECATED for Google, see below)
- `expo-secure-store` 15.0.8 (already installed, correct for JWT storage)
- `expo-apple-authentication` 8.0.8 (already installed)
- `expo-web-browser` 15.0.10 (already installed)
- `expo-crypto` 15.0.8 (already installed, needed for PKCE nonce)
- `axios` 1.14.0, `@tanstack/react-query` 5.96.2
- `react-hook-form` 7.72.1, `zod` 4.3.6, `@hookform/resolvers` 5.2.2

---

## CRITICAL: Backend NestJS Version Mismatch

**Finding (HIGH confidence, verified against npm registry):**
The backend `package.json` declares `@nestjs/common: ^7.5.1` but has `@nestjs/mongoose: ^11.0.4` and `@nestjs/config: ^4.0.3` installed. Both require `@nestjs/common ^10 || ^11`. The app currently builds and starts because npm resolved and installed the v7 packages specified in `package.json`, but the peer dependency conflict means auth packages cannot be added at their current versions.

**Required action:** Upgrade NestJS core to v10 before adding auth packages.

All `@nestjs/*` auth packages (`@nestjs/jwt`, `@nestjs/passport`) at their current versions (10.x/11.x) require `@nestjs/common ^10 || ^11`. There is no version of `@nestjs/passport` or `@nestjs/jwt` that supports `@nestjs/common` v7 and is still maintained.

**Upgrade scope (backend only):**
```
@nestjs/common        7.6.18  →  10.4.22
@nestjs/core          7.6.18  →  10.4.22
@nestjs/platform-express  7.6.18  →  10.4.22
@nestjs/testing       7.6.18  →  10.4.22
@nestjs/cli           7.5.1   →  10.x (devDep)
@nestjs/schematics    7.1.3   →  10.x (devDep)
```
`@nestjs/mongoose` (11.0.4), `@nestjs/config` (4.0.3) are already at v10/v11-compatible versions — do not change them.

**Breaking changes NestJS 7 → 10 that affect this project:**
- No HttpModule from `@nestjs/common` (not used here — not a blocker)
- TypeScript >= 4.8 required (currently `^4.0.5` — upgrade to `^5.0.0`)
- Node.js >= 16 required (verify runtime environment)
- The `@Module` and DI APIs are unchanged — existing module wiring will not break

---

## Recommended Stack: New Additions for Auth

### Backend — New Packages

| Package | Version | Purpose | Why |
|---------|---------|---------|-----|
| `@nestjs/jwt` | 10.2.0 | Sign and verify JWTs | Official NestJS JWT module; `JwtModule.register()` + `JwtService.sign()` |
| `@nestjs/passport` | 10.0.3 | Passport strategy integration | Provides `PassportStrategy` base class and `AuthGuard` factory; required to use `passport-jwt` inside NestJS DI |
| `passport` | 0.7.0 | Core passport library | Peer dep of `@nestjs/passport`; session-less here (JWT only) |
| `passport-jwt` | 4.0.1 | JWT bearer token validation | Extracts and validates JWT from `Authorization: Bearer` header on protected routes |
| `bcrypt` | 5.1.1 | Password hashing | Industry standard; native C++ bindings (faster than `bcryptjs`); `bcrypt.hash()` / `bcrypt.compare()` |
| `google-auth-library` | 9.x | Verify Google ID tokens | Official Google library; `OAuth2Client.verifyIdToken()` is the authoritative verification method |
| `apple-signin-auth` | 2.0.0 | Verify Apple ID tokens | Fetches Apple's JWKS and verifies JWT signature; well-maintained, ~50k weekly downloads |

**Types (devDependencies):**

| Package | Version | Purpose |
|---------|---------|---------|
| `@types/passport-jwt` | latest | TypeScript types for passport-jwt |
| `@types/bcrypt` | 5.x | TypeScript types for bcrypt |

### Mobile — New Package

| Package | Version | Purpose | Why |
|---------|---------|---------|-----|
| `@react-native-google-signin/google-signin` | 14.x | Google Sign-In | Required — `expo-auth-session` browser-based Google OAuth is broken as of Expo SDK 53 (Expo maintainers confirmed they no longer maintain Google OAuth support in `expo-auth-session`). This native library is the official recommendation. |

**Mobile packages already installed that ARE needed for auth (no action required):**
- `expo-secure-store` — JWT persistence
- `expo-apple-authentication` — Apple Sign-In (iOS)
- `expo-web-browser` — still used by `expo-auth-session` for non-Google flows, and for redirect handling
- `expo-crypto` — PKCE nonce generation
- `expo-auth-session` — still present; usable for non-Google OAuth if needed

---

## CRITICAL: Google OAuth — expo-auth-session Is Broken in SDK 53+

**Finding (HIGH confidence):** Expo SDK 53 broke browser-based Google OAuth. An Expo maintainer explicitly stated: "we no longer maintain any libraries to support Google auth." The `expo-auth-session` package remains in the repo and is still installed, but Google-specific flows that rely on the Expo proxy (`useProxy: true`) or the `google` provider stopped working in SDK 53.

**Required approach for Expo SDK 54 (this project):**
Use `@react-native-google-signin/google-signin` for the native Google Sign-In sheet.

**Flow:**
1. Mobile calls `GoogleSignin.signIn()` — shows native Google picker
2. Library returns `idToken` (a signed JWT from Google)
3. Mobile POSTs `{ idToken }` to NestJS `POST /auth/google`
4. Backend calls `OAuth2Client.verifyIdToken({ idToken, audience: GOOGLE_CLIENT_ID })`
5. Backend upserts user by `googleId`, returns app-scoped JWT

**Implication for Expo Go:** `@react-native-google-signin/google-signin` requires native code. It does not work in Expo Go. The project must use a development build or EAS `preview` APK for testing Google Sign-In. This is already the case since the project uses EAS Build — no new constraint.

**Config plugin setup (`app.json`):**
```json
{
  "plugins": [
    ["@react-native-google-signin/google-signin", {
      "iosUrlScheme": "com.googleusercontent.apps.YOUR_REVERSED_CLIENT_ID"
    }]
  ]
}
```

---

## Apple Sign-In: expo-apple-authentication

**Status:** Already installed (`expo-apple-authentication` 8.0.8). No new package needed.

**Backend flow:**
1. Mobile calls `AppleAuthentication.signInAsync()` — returns `identityToken` (signed JWT from Apple)
2. Mobile POSTs `{ identityToken }` to NestJS `POST /auth/apple`
3. Backend uses `apple-signin-auth` to verify: fetches Apple's JWKS, verifies signature
4. Backend upserts user by `sub` (Apple user ID), returns app-scoped JWT

**Apple Sign-In requirement:** Apple mandates Sign In with Apple on any iOS app that offers third-party social login. For Android APK (this project's current target), it is not required but should be implemented anyway since `expo-apple-authentication` is already installed and the backend endpoint is needed for iOS demo.

**Platform gating:**
```typescript
import { Platform } from 'react-native';
if (Platform.OS === 'ios') { /* render Apple button */ }
```

---

## JWT Persistence: expo-secure-store

**Status:** Already installed (`expo-secure-store` 15.0.8). No new package needed.

**Pattern:**
```typescript
// Store on login
await SecureStore.setItemAsync('jwt', token);

// Read on app launch (in AuthContext)
const token = await SecureStore.getItemAsync('jwt');

// Clear on logout
await SecureStore.deleteItemAsync('jwt');
```

**Key size limit:** 2048 bytes. Standard JWTs (~500 bytes) are well within limit.

---

## NestJS Auth Module Structure

```
backend/src/
  auth/
    auth.module.ts
    auth.controller.ts    ← POST /auth/register, /auth/login, /auth/google, /auth/apple
    auth.service.ts       ← business logic, bcrypt, token issuance
    strategies/
      jwt.strategy.ts     ← validates Bearer token on protected routes
    guards/
      jwt-auth.guard.ts   ← @UseGuards(JwtAuthGuard)
  users/
    users.module.ts
    users.service.ts      ← findByEmail, findByGoogleId, upsert
    schemas/
      user.schema.ts      ← email?, password?, googleId?, appleId?, name
```

**User schema additions for OAuth:**
```typescript
@Prop({ sparse: true })   // null for email-only users
googleId?: string;

@Prop({ sparse: true })   // null for non-Apple users
appleId?: string;

@Prop({ required: false })
password?: string;        // null/undefined for OAuth-only users
```

---

## Version Compatibility Matrix

| Package | Version | Compatible With | Notes |
|---------|---------|-----------------|-------|
| `@nestjs/jwt` | 10.2.0 | `@nestjs/common ^10` | Use 10.x not 11.x — matches nest/common 10.4.22 target |
| `@nestjs/passport` | 10.0.3 | `@nestjs/common ^10` | Use 10.x — latest that requires only `^10` (11.x needs `^11`) |
| `passport` | 0.7.0 | `@nestjs/passport ^10` | Peer dep; 0.7 is current |
| `passport-jwt` | 4.0.1 | `passport ^0.5-0.7` | Current stable |
| `@react-native-google-signin/google-signin` | 14.x | `expo >=52` | Peer dep confirmed for Expo 52+; SDK 54 compatible |
| `bcrypt` | 5.1.1 | Node 16+ | Native bindings; requires Node >= 16 (NestJS 10 requirement satisfied) |
| `google-auth-library` | 9.x | Node 18+ | v9 requires Node 18+; if Railway/Render runtime is Node 16, use v8.x |
| `apple-signin-auth` | 2.0.0 | Node 14+ | No breaking peer deps |

**Warning on `google-auth-library` v9:** Requires Node 18+. Verify the Node.js version on Railway/Render before pinning to v9. If the deployment runtime is Node 16, use `google-auth-library@8.9.0` instead — API is identical for `verifyIdToken`.

---

## Alternatives Considered

| Recommended | Alternative | Why Not |
|-------------|-------------|---------|
| `@react-native-google-signin/google-signin` | `expo-auth-session` (Google provider) | Broken in SDK 53+; Expo maintainers confirmed no longer supported |
| `bcrypt` | `bcryptjs` | `bcryptjs` is pure JS, 2-3x slower; no reason to use it in a Node backend with native module support |
| `apple-signin-auth` | `verify-apple-id-token` | Both are similar; `apple-signin-auth` has broader API surface (also handles code exchange if needed); slightly more widely used |
| `@nestjs/jwt` + `@nestjs/passport` | Raw `jsonwebtoken` + custom middleware | Official NestJS modules provide DI-friendly wrappers, `AuthGuard` factory, and `PassportStrategy` base class — considerably less boilerplate |
| NestJS v10 upgrade | Stay on v7 + use old `@nestjs/passport` v8.x | `@nestjs/mongoose` 11.x and `@nestjs/config` 4.x are already installed and require `^10`; the project is already in a broken peer dep state; upgrading now unifies the stack |

## What NOT to Add

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| `passport-google-oauth20` | Server-side OAuth callback strategy — wrong pattern for mobile apps where the client gets the token | `google-auth-library` (`verifyIdToken`) |
| `passport-apple` | Same wrong pattern (expects server-side callback URL); adds complexity with no benefit | `apple-signin-auth` directly |
| `express-session` / `connect-mongo` | Session-based auth; contradicts JWT stateless design | JWT + `expo-secure-store` |
| `AsyncStorage` for tokens | Plaintext storage; accessible on rooted devices | `expo-secure-store` (already installed) |
| `firebase-admin` | Heavy dependency (Firebase SDK) to replace a simple `verifyIdToken` call | `google-auth-library` (5kb vs 50MB+) |
| `jsonwebtoken` for Google token verification | Google tokens use dynamic certificates; `jsonwebtoken.verify()` requires static secrets; cannot correctly verify Google's rotating certs | `google-auth-library.OAuth2Client.verifyIdToken()` |
| `@nestjs/common` v11 | Newer than needed; `@nestjs/mongoose` 11.x supports both `^10 || ^11`; upgrading to v11 risks other breaking changes | Pin at `^10.4.22` |

---

## Installation Commands

### Backend — NestJS Upgrade + Auth Packages

```bash
cd backend

# Step 1: Upgrade NestJS core to v10 (resolve existing peer dep mismatch)
npm install @nestjs/common@^10.4.22 @nestjs/core@^10.4.22 @nestjs/platform-express@^10.4.22

# Step 2: Upgrade dev tooling
npm install -D @nestjs/cli@^10 @nestjs/schematics@^10 @nestjs/testing@^10.4.22

# Step 3: Upgrade TypeScript (NestJS 10 requires >= 4.8; use 5.x)
npm install -D typescript@^5.0.0

# Step 4: Auth packages
npm install @nestjs/jwt@^10.2.0 @nestjs/passport@^10.0.3 passport@^0.7.0 passport-jwt@^4.0.1

# Step 5: Password hashing
npm install bcrypt@^5.1.1

# Step 6: Social auth verification
npm install google-auth-library@^9.0.0   # or @8.x if Node 16 runtime
npm install apple-signin-auth@^2.0.0

# Step 7: TypeScript types
npm install -D @types/passport-jwt @types/bcrypt
```

### Mobile — Google Sign-In (only new package needed)

```bash
cd mobile

# Use npx expo install to pin to SDK 54-compatible version
npx expo install @react-native-google-signin/google-signin
```

Then add config plugin to `app.json`:
```json
{
  "expo": {
    "plugins": [
      "@react-native-google-signin/google-signin"
    ]
  }
}
```

A new EAS build is required after adding this plugin (native code change).

---

## Sources

- npm registry (live queries 2026-04-07) — `@nestjs/passport` peer deps, `@nestjs/jwt` peer deps, all version numbers — HIGH confidence
- https://docs.expo.dev/guides/google-authentication/ — Official Expo recommendation for `@react-native-google-signin/google-signin` — HIGH confidence
- https://react-native-google-signin.github.io/docs/setting-up/expo — Expo setup guide for native Google Sign-In — HIGH confidence
- https://github.com/nestjs/passport/releases — NestJS/passport release history confirming v11 targets NestJS 11 — HIGH confidence
- Expo SDK 53 Google OAuth breakage: multiple community sources + Expo maintainer statement — HIGH confidence
- `google-auth-library` official npm page — Node 18+ requirement for v9 — MEDIUM confidence (inferred from package.json engines field pattern; verify before pinning)
- `apple-signin-auth` GitHub: https://github.com/a-tokyo/apple-signin-auth — MEDIUM confidence

---
*Stack research for: RideTogether v1.1 Authentication*
*Researched: 2026-04-07*
*Replaces: previous STACK.md (pre-v1.0; assumed NestJS 10 and Expo 52; both were incorrect)*

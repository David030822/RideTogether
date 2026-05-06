# Architecture Patterns

**Project:** RideTogether
**Domain:** Geospatial mobile app — React Native (Expo) + NestJS + MongoDB
**Researched:** 2026-04-07 (v1.1 update — auth integration)
**Confidence:** HIGH (patterns verified against official docs: NestJS, Expo Router, Google Auth Library, Apple Authentication)

---

## Scope of This Document

This document was updated for v1.1 (Authentication milestone) and focuses on:

1. What new backend modules are needed and how they wire into the existing AppModule
2. What existing files get modified
3. Data flows for all three auth paths (email/password, Google, Apple)
4. Expo Router navigation guard pattern using Stack.Protected + SessionProvider
5. JWT storage and interceptor wiring
6. Suggested build order with dependency rationale

Sections 2–10 covering geospatial queries, error handling, API response shapes, and component boundary principles from v1.0 remain valid and unchanged.

---

## 1. NestJS Module Structure

### Existing Module State (after v1.0)

```
backend/src/
  app.module.ts           ← imports ConfigModule, MongooseModule, HealthModule, RidesModule
  main.ts                 ← ValidationPipe, CORS, port — no changes needed for auth
  health/                 ← unchanged
  rides/
    rides.module.ts       ← MongooseModule.forFeature([RideSchema]) only — no controller yet
    schemas/
      ride.schema.ts      ← complete with 2dsphere index
```

### New Modules to Create (v1.1)

```
backend/src/
  users/
    users.module.ts       ← NEW: exports UsersService (imported by AuthModule)
    users.service.ts      ← NEW: findByEmail, findById, create, findOrCreateOAuth
    schemas/
      user.schema.ts      ← NEW: Mongoose schema — email, passwordHash, name, provider, providerId

  auth/
    auth.module.ts        ← NEW: imports UsersModule, PassportModule, JwtModule
    auth.controller.ts    ← NEW: POST /auth/register, /auth/login, /auth/google, /auth/apple, GET /auth/me
    auth.service.ts       ← NEW: validateUser, register, login, googleLogin, appleLogin
    strategies/
      local.strategy.ts   ← NEW: PassportStrategy(Strategy) — validates email+password on POST /auth/login
      jwt.strategy.ts     ← NEW: PassportStrategy(Strategy) — validates Bearer token on every protected route
    guards/
      jwt-auth.guard.ts   ← NEW: AuthGuard('jwt') thin wrapper — apply to protected routes
      local-auth.guard.ts ← NEW: AuthGuard('local') thin wrapper — apply to POST /auth/login only
    decorators/
      current-user.decorator.ts  ← NEW: @CurrentUser() pulls req.user off request
    dto/
      register.dto.ts     ← NEW: email, password, name
      login.dto.ts        ← NEW: email, password
      google-login.dto.ts ← NEW: idToken string
      apple-login.dto.ts  ← NEW: identityToken, fullName (optional object)
```

### Existing Files Modified (v1.1)

| File | What Changes |
|------|-------------|
| `backend/src/app.module.ts` | Add `UsersModule` and `AuthModule` to `imports[]` |
| `backend/src/rides/rides.module.ts` | No changes yet — ride CRUD endpoints come in a later phase |
| `mobile/app/_layout.tsx` | Wrap QueryClientProvider with `SessionProvider`; add `Stack.Protected` guard |
| `mobile/src/api/client.ts` | Wire the request interceptor (JWT token) and 401 response interceptor |
| `mobile/src/types/index.ts` | Add `AuthResponse` interface `{ access_token: string }` |

### Module Dependency Graph (after v1.1)

```
AppModule
  ├── ConfigModule (global)
  ├── MongooseModule.forRootAsync(...)
  ├── HealthModule          ← unchanged
  ├── RidesModule           ← unchanged (schema registered, no controller yet)
  ├── UsersModule           ← NEW — exports UsersService
  └── AuthModule            ← NEW — imports UsersModule, PassportModule, JwtModule
```

Key constraint: RidesModule does NOT import AuthModule. Guards reference the JWT strategy registered globally via PassportModule. UsersModule exports UsersService so AuthModule can validate and create users.

---

## 2. User Schema

```typescript
// users/schemas/user.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, trim: true, lowercase: true })
  email!: string;

  // Null for OAuth users who never set a password
  @Prop({ type: String, default: null })
  passwordHash!: string | null;

  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ type: String, enum: ['email', 'google', 'apple'], default: 'email' })
  provider!: 'email' | 'google' | 'apple';

  // Stable provider-specific user ID (Google sub, Apple sub) — null for email users
  @Prop({ type: String, default: null })
  providerId!: string | null;
}

export const UserSchema = SchemaFactory.createForClass(User);

// Unique index on email — prevents duplicate registrations
UserSchema.index({ email: 1 }, { unique: true });

// Composite index for OAuth lookups — used by findOrCreateOAuth
UserSchema.index({ provider: 1, providerId: 1 });
```

The `providerId` field plus `provider` composite index is critical for Apple Sign-In — Apple stops sending `email` after the first sign-in, so subsequent logins must be found by `(provider, providerId)` alone.

---

## 3. AuthModule Configuration

```typescript
// auth/auth.module.ts
import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { LocalStrategy } from './strategies/local.strategy';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    UsersModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '7d' },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, LocalStrategy, JwtStrategy],
})
export class AuthModule {}
```

`JwtModule.registerAsync` mirrors the existing `MongooseModule.forRootAsync` pattern already established in AppModule — consistent with the project's ConfigService injection style.

---

## 4. Data Flow: Email/Password Auth

### Registration: POST /auth/register

```
Mobile (email + password + name)
  → ValidationPipe validates RegisterDto
  → AuthService.register()
      → UsersService.findByEmail(email)  [check no duplicate]
      → bcrypt.hash(password, 10)
      → UsersService.create({ email, passwordHash, name, provider: 'email' })
      → JwtService.sign({ sub: user._id, email })
  → 200 { access_token: "eyJ..." }
Mobile stores token → SecureStore.setItemAsync('access_token', token)
```

### Login: POST /auth/login

```
Mobile (email + password)
  → LocalAuthGuard triggers LocalStrategy.validate()
      → AuthService.validateUser(email, password)
          → UsersService.findByEmail(email)
          → bcrypt.compare(password, user.passwordHash)
          → returns user or null → throws UnauthorizedException
  → AuthController.login() receives validated user from req.user
  → AuthService.login(user)
      → JwtService.sign({ sub: user._id, email })
  → 200 { access_token: "eyJ..." }
```

---

## 5. Data Flow: Google OAuth

### Mobile Side

```
User taps "Sign in with Google"
  → GoogleSignin.signIn()           [@react-native-google-signin/google-signin]
  → returns { idToken: "...", user: { email, name, ... } }
  → POST /auth/google { idToken }
```

Note: `@react-native-google-signin/google-signin` is the library listed in the Expo documentation as of 2025 for managed workflow. It requires a config plugin in `app.json` and a development build (cannot run in Expo Go). The `idToken` is a signed JWT from Google containing `sub`, `email`, `name`.

### Backend Side

```
POST /auth/google { idToken }
  → ValidationPipe validates GoogleLoginDto
  → AuthService.googleLogin(idToken)
      → OAuth2Client.verifyIdToken({ idToken, audience: GOOGLE_WEB_CLIENT_ID })
          [google-auth-library npm package]
          → verifies signature, aud, exp, iss
          → returns payload { sub, email, name }
      → UsersService.findOrCreateOAuth('google', sub, email, name)
          → find by { provider: 'google', providerId: sub }
          → if not found: create user
      → JwtService.sign({ sub: user._id, email })
  → 200 { access_token: "eyJ..." }
```

Environment variables needed: `GOOGLE_WEB_CLIENT_ID` (from Google Cloud Console OAuth 2.0 credentials — Web application type). For multi-platform verification pass iOS and Android client IDs as additional audience array members.

---

## 6. Data Flow: Apple Sign-In

### Mobile Side

```
User taps "Sign in with Apple" (iOS only — AppleAuthenticationButton)
  → AppleAuthentication.signInAsync({
      requestedScopes: [FULL_NAME, EMAIL]
    })
  → returns { identityToken, authorizationCode, email, fullName, user }
  → POST /auth/apple { identityToken, fullName }
```

`email` and `fullName` on the device credential are only populated on the FIRST sign-in. Send `identityToken` and `fullName` to the backend for every request — the backend handles nullability.

### Backend Side

```
POST /auth/apple { identityToken, fullName? }
  → ValidationPipe validates AppleLoginDto
  → AuthService.appleLogin(identityToken, fullName)
      → appleSignin.verifyIdToken(identityToken, {
          audience: APPLE_CLIENT_ID  // bundle ID e.g. com.yourcompany.ridetogether
        })
          [apple-signin-auth npm package]
          → fetches Apple's JWKS, verifies signature
          → returns payload { sub, email? }
      → sub = Apple user ID (stable, unique per app per user)
      → email = present only on first login
      → name derived from fullName parameter (only present on first login)
      → UsersService.findOrCreateOAuth('apple', sub, email, name)
      → JwtService.sign({ sub: user._id, email })
  → 200 { access_token: "eyJ..." }
```

Environment variable needed: `APPLE_CLIENT_ID` — this is the app's bundle ID (e.g. `com.yourcompany.ridetogether`), NOT a secret. Apple uses the bundle ID as the audience claim in the identityToken.

Critical: `findOrCreateOAuth` must look up by `(provider, providerId)` first, then fall back to email lookup. On subsequent Apple logins, `email` is absent from the identityToken — only `sub` is available.

---

## 7. JWT Protected Route Flow

```
Mobile request (e.g. POST /rides)
  → Axios interceptor reads SecureStore.getItemAsync('access_token')
  → Sets header: Authorization: Bearer eyJ...
  → Request hits NestJS
  → JwtAuthGuard → JwtStrategy.validate()
      → ExtractJwt.fromAuthHeaderAsBearerToken() extracts token
      → passport-jwt verifies signature + expiry using JWT_SECRET
      → calls validate({ sub, email }) → returns { userId, email }
      → attached to req.user
  → Controller method receives user via @CurrentUser() decorator
```

For the 401 case (expired/missing token):

```
JwtStrategy throws UnauthorizedException
  → NestJS returns 401 { statusCode: 401, message: "Unauthorized" }
  → Axios response interceptor intercepts 401
  → Calls AuthContext.logout() → clears SecureStore → sets token = null
  → Expo Router Stack.Protected guard fires → redirects to sign-in screen
```

---

## 8. findOrCreateOAuth — Upsert Pattern

This is the critical service method that handles both first-time and returning OAuth users:

```typescript
// users/users.service.ts
async findOrCreateOAuth(
  provider: 'google' | 'apple',
  providerId: string,
  email: string | undefined,
  name: string | undefined,
): Promise<UserDocument> {
  // Step 1: Try to find by (provider, providerId) — handles all returning users
  // For Apple: this is the ONLY reliable lookup after first login
  let user = await this.userModel.findOne({ provider, providerId }).exec();
  if (user) return user;

  // Step 2: If not found by providerId, check if email already exists
  // Handles case: user registered with email first, then tries Google with same email
  if (email) {
    user = await this.userModel.findOne({ email }).exec();
    if (user) {
      // Link OAuth provider to existing email account
      user.provider = provider;
      user.providerId = providerId;
      await user.save();
      return user;
    }
  }

  // Step 3: First-time OAuth user — create new account
  return this.userModel.create({
    email: email ?? `${provider}.${providerId}@noemail.local`,
    name: name ?? 'Cyclist',
    provider,
    providerId,
    passwordHash: null,
  });
}
```

The email placeholder (`noemail.local`) handles Apple users after first login when email is absent. The unique index on email means the placeholder must be deterministic and unique — using `provider.providerId` ensures that.

---

## 9. Expo Router Navigation Guard (Stack.Protected Pattern)

Expo Router SDK 53+ introduces `Stack.Protected`, which replaces the older redirect-in-layout approach. This project uses Expo 54 (`expo: ~54.0.33`), so Stack.Protected is available.

### SessionProvider (new file)

```typescript
// mobile/src/auth/SessionProvider.tsx
import React, { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';

interface SessionContextValue {
  token: string | null;
  isLoading: boolean;
  signIn: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);
const TOKEN_KEY = 'access_token';

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Restore token on app launch — runs once
    SecureStore.getItemAsync(TOKEN_KEY)
      .then(setToken)
      .finally(() => setIsLoading(false));
  }, []);

  const signIn = async (newToken: string) => {
    await SecureStore.setItemAsync(TOKEN_KEY, newToken);
    setToken(newToken);
  };

  const signOut = async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    setToken(null);
  };

  return (
    <SessionContext.Provider value={{ token, isLoading, signIn, signOut }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}
```

### Root Layout (modified)

```typescript
// mobile/app/_layout.tsx  — MODIFIED
import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider, useSession } from '../src/auth/SessionProvider';

const queryClient = new QueryClient();

function RootNavigator() {
  const { token, isLoading } = useSession();

  // Prevent flash of unauthenticated content while SecureStore loads
  if (isLoading) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Protected group — only accessible when token exists */}
      <Stack.Protected guard={!!token}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>

      {/* Auth group — accessible when unauthenticated */}
      <Stack.Protected guard={!token}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>
        <RootNavigator />
      </QueryClientProvider>
    </SessionProvider>
  );
}
```

`Stack.Protected` with `guard={!!token}` means: when `token` is null, the `(tabs)` group is inaccessible and Expo Router redirects to the first available screen (the `(auth)` group). When `token` is set, the reverse applies. This handles deep links too — a deep link to a protected screen when unauthenticated will redirect to sign-in.

### Auth Group Layout (new)

```typescript
// mobile/app/(auth)/_layout.tsx  — NEW
import { Stack } from 'expo-router';

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
```

The existing `login.tsx` and `register.tsx` stubs are already in `(auth)/` — they just need to be implemented.

---

## 10. Axios Interceptor Wiring (Existing File Modified)

The `client.ts` file already has the correct comment stubs. The v1.1 implementation:

```typescript
// mobile/src/api/client.ts  — MODIFIED
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor: attach JWT from SecureStore to every request
apiClient.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: 401 means token expired/invalid
// The interceptor cannot directly call signOut (no React context access here).
// Instead, dispatch a global event that SessionProvider listens to.
// Simple approach for MVP: export a logout callback that gets wired in at app init.
let _onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: () => void) {
  _onUnauthorized = handler;
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && _onUnauthorized) {
      _onUnauthorized();
    }
    const message = error.response?.data?.message ?? error.message ?? 'Unknown error';
    return Promise.reject(new Error(message));
  },
);
```

Wire `setUnauthorizedHandler` inside the SessionProvider's `useEffect` or in `_layout.tsx` after the provider mounts:

```typescript
// In RootNavigator or SessionProvider useEffect
import { setUnauthorizedHandler } from '../src/api/client';

useEffect(() => {
  setUnauthorizedHandler(signOut);
}, [signOut]);
```

This avoids circular dependency between the auth context and the API client.

---

## 11. Auth API Module (New File)

```typescript
// mobile/src/api/auth.api.ts  — NEW
import { apiClient } from './client';

export interface AuthResponse {
  access_token: string;
}

export const authApi = {
  register: (data: { email: string; password: string; name: string }) =>
    apiClient.post<AuthResponse>('/auth/register', data).then(r => r.data),

  login: (data: { email: string; password: string }) =>
    apiClient.post<AuthResponse>('/auth/login', data).then(r => r.data),

  googleLogin: (idToken: string) =>
    apiClient.post<AuthResponse>('/auth/google', { idToken }).then(r => r.data),

  appleLogin: (identityToken: string, fullName?: { givenName?: string | null; familyName?: string | null } | null) =>
    apiClient.post<AuthResponse>('/auth/apple', { identityToken, fullName }).then(r => r.data),

  me: () =>
    apiClient.get<{ _id: string; email: string; name: string; provider: string }>('/auth/me').then(r => r.data),
};
```

---

## 12. Suggested Build Order

The dependency graph drives this order. Each step must complete before the next can be tested end-to-end.

### Step 1 — Backend: User Schema + UsersModule

**Why first:** AuthModule imports UsersService. Nothing auth-related works without the User document existing.

Files: `users/schemas/user.schema.ts`, `users/users.service.ts`, `users/users.module.ts`
Test: Unit test `UsersService.create()` and `findByEmail()` with an in-memory Mongoose mock.

### Step 2 — Backend: AuthModule Skeleton + Email/Password Endpoints

**Why second:** Establishes the full auth plumbing. Google and Apple are layered on top. Email/password is testable with curl before any mobile work.

Files: `auth/auth.module.ts`, `auth/auth.service.ts`, `auth/auth.controller.ts`, `auth/strategies/local.strategy.ts`, `auth/strategies/jwt.strategy.ts`, `auth/guards/jwt-auth.guard.ts`, `auth/guards/local-auth.guard.ts`, `auth/decorators/current-user.decorator.ts`, all DTOs
Modify: `app.module.ts` (add UsersModule, AuthModule)
Test: `POST /auth/register` and `POST /auth/login` with curl. Verify `GET /auth/me` returns 401 without token and 200 with valid token.

### Step 3 — Backend: Google Token Verification Endpoint

**Why third:** Depends on `findOrCreateOAuth` which is part of UsersService (Step 1). Isolated from Apple — can be tested independently.

Files: Add `googleLogin()` to `auth.service.ts`, add `POST /auth/google` to `auth.controller.ts`, add `google-login.dto.ts`
Dependencies: `npm install google-auth-library`
New env var: `GOOGLE_WEB_CLIENT_ID`
Test: Use a real Google idToken from the Google OAuth Playground to verify the endpoint.

### Step 4 — Backend: Apple Token Verification Endpoint

**Why fourth:** Same structure as Google but with Apple-specific quirks (email absent on re-login). Best tested after Google path is confirmed working.

Files: Add `appleLogin()` to `auth.service.ts`, add `POST /auth/apple` to `auth.controller.ts`, add `apple-login.dto.ts`
Dependencies: `npm install apple-signin-auth`
New env var: `APPLE_CLIENT_ID` (bundle ID)
Note: Full end-to-end testing of Apple Sign-In requires a physical iOS device (Simulator does not support Sign in with Apple in managed Expo workflow).

### Step 5 — Mobile: SessionProvider + Axios Interceptors

**Why fifth:** All mobile auth screens depend on SessionProvider. The Axios interceptors gate all API calls. This is the mobile foundation analogous to Step 1–2 on the backend.

Files: `src/auth/SessionProvider.tsx` (new), modify `src/api/client.ts`, modify `app/_layout.tsx`
Test: Launch app — should redirect to `(auth)/login` on first launch. Install token manually via SecureStore in a test screen and verify app opens to `(tabs)`.

### Step 6 — Mobile: Login + Register Screens

**Why sixth:** Screens depend on SessionProvider (Step 5) and backend endpoints (Steps 2–4).

Files: Implement `app/(auth)/login.tsx`, `app/(auth)/register.tsx`, new `src/api/auth.api.ts`
Dependencies: `react-hook-form` and `zod` already in package.json
Test: Full round-trip — register a new user, log in, verify token stored, verify `(tabs)` loads.

### Step 7 — Mobile: Google Sign-In Integration

**Why seventh:** Requires a development build (cannot run in Expo Go). Should come after basic email/password flow is confirmed working, so the auth plumbing is validated before adding the native dependency complexity.

Files: Modify `app/(auth)/login.tsx` (add Google button), update `app.json` (config plugin)
Dependencies: `npm install @react-native-google-signin/google-signin` + EAS development build
Test: Full round-trip on a physical device or emulator with a development build.

### Step 8 — Mobile: Apple Sign-In Integration

**Why eighth:** iOS-only, requires a physical device, needs Apple Developer account configuration (Sign in with Apple capability on App ID). Depends on the auth flow from Step 6 being solid.

Files: Modify `app/(auth)/login.tsx` (add AppleAuthenticationButton from `expo-apple-authentication` already installed)
Note: `expo-apple-authentication` is already in `mobile/package.json`. The backend endpoint (Step 4) must be deployed or accessible for this to be testable on device.
Test: Physical iOS device only.

---

## 13. New Environment Variables Required

| Variable | Where | Purpose |
|----------|-------|---------|
| `JWT_SECRET` | backend `.env` | JWT signing secret — already in CLAUDE.md spec |
| `GOOGLE_WEB_CLIENT_ID` | backend `.env` | Used by `OAuth2Client.verifyIdToken()` audience check |
| `APPLE_CLIENT_ID` | backend `.env` | App bundle ID — used as audience in Apple token verification |
| `EXPO_PUBLIC_API_URL` | mobile `.env` | Already planned; required for auth API calls to reach backend |

No new env vars are needed on the mobile side for auth — Google and Apple OAuth are handled by native SDKs that read from `app.json` config plugin entries, not environment variables.

---

## 14. Component Boundaries (Updated for Auth)

| Layer | Responsibility | Does NOT do |
|-------|----------------|-------------|
| NestJS AuthController | HTTP routing for `/auth/*`, applies LocalAuthGuard on login | Business logic, token storage |
| NestJS AuthService | Credential validation, OAuth token verification, JWT signing | HTTP knowledge, Mongoose queries |
| NestJS UsersService | User document CRUD, `findOrCreateOAuth` upsert | Auth logic, JWT operations |
| User Mongoose Schema | Data shape, unique indexes, no password in toJSON | Validation (use DTOs) |
| SessionProvider | Token persistence via SecureStore, exposes `signIn`/`signOut`/`token` | API calls |
| Axios client interceptors | Attaches token to requests, handles 401 by calling `_onUnauthorized` | Auth logic, UI |
| Auth screens (login/register) | Form, calls authApi, calls `signIn(token)` on success | Token storage (delegates to SessionProvider) |
| Stack.Protected in _layout.tsx | Route gating based on `!!token` from SessionProvider | Auth logic |

---

## 15. Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| NestJS AuthModule structure | HIGH | Standard NestJS/Passport pattern; matches official docs |
| User schema + findOrCreateOAuth | HIGH | Standard Mongoose upsert; Apple email-absence behavior is documented |
| JwtModule.registerAsync | HIGH | Matches existing ConfigService injection pattern in AppModule |
| google-auth-library verifyIdToken | HIGH | Official Google library, stable API |
| apple-signin-auth library | MEDIUM | Community-maintained; verify currently active. `jwks-rsa` is an alternative if needed |
| Stack.Protected guard pattern | HIGH | Official Expo Router docs; confirmed available in Expo 54 (SDK 53+) |
| expo-secure-store token storage | HIGH | Official Expo recommendation for JWT in React Native |
| Axios interceptor + unauthorizedHandler | MEDIUM | Pattern is sound; specific wiring implementation may need adjustment based on app lifecycle |
| Google Sign-In config plugin (Expo managed) | MEDIUM | Requires development build; specific app.json config values depend on Google Cloud Console setup |
| Apple Sign-In on Expo managed | MEDIUM | Physical device required; requires Apple Developer account capability setup |

---

## Sources

- NestJS official docs — Authentication, Passport, Guards, Custom Decorators (docs.nestjs.com/security/authentication)
- Expo Router docs — Authentication with Stack.Protected (docs.expo.dev/router/advanced/authentication/)
- Expo Router docs — Protected routes (docs.expo.dev/router/advanced/protected/)
- Expo AuthSession docs (docs.expo.dev/guides/authentication/)
- Expo Apple Authentication docs (docs.expo.dev/versions/latest/sdk/apple-authentication/)
- Expo Google Authentication guide (docs.expo.dev/guides/google-authentication/)
- Google Auth Library Node.js — verifyIdToken (developers.google.com/identity/gsi/web/guides/verify-google-id-token)
- react-native-google-signin Expo setup (react-native-google-signin.github.io/docs/setting-up/expo)
- apple-signin-auth npm package / Forward Digital implementation guide
- expo-secure-store docs (official Expo recommendation for token storage)

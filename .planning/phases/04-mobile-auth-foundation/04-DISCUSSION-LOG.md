# Phase 4: Mobile Auth Foundation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-28
**Phase:** 4-mobile-auth-foundation
**Areas discussed:** Auth state location, Navigation guard style, 401 auto-logout behavior, Token storage shape

---

## Auth State Location

| Option | Description | Selected |
|--------|-------------|----------|
| Standalone src/context/AuthContext.tsx | Dedicated file exports AuthContext + SessionProvider + useSession hook. Any screen imports useSession directly — no prop drilling. | ✓ |
| Inline in _layout.tsx | Session state lives directly inside RootLayout. Simpler initially, but screens can't call useSession without prop drilling. | |

**User's choice:** Standalone src/context/AuthContext.tsx
**Notes:** Preferred for reusability across screens (e.g. Profile logout button in Phase 5+).

---

### Auth State — Hook surface

| Option | Description | Selected |
|--------|-------------|----------|
| token + signIn + signOut | Minimal surface: token string, signIn(token), signOut(). | ✓ |
| user object + token + signIn + signOut | Also decodes JWT payload, exposes { id, email, name }. | |
| isLoading + isAuthenticated + token + signIn + signOut | Adds boolean helpers. | |

**User's choice:** token + signIn + signOut
**Notes:** Keep the public API minimal; isRestoring is internal to SessionProvider only.

---

## Navigation Guard Style

| Option | Description | Selected |
|--------|-------------|----------|
| Root app/index.tsx redirect file | Standard Expo Router pattern — reads useSession(), calls router.replace to auth or tabs. | ✓ |
| useEffect in _layout.tsx | Guard logic inside RootLayout useEffect. Fewer files but buried logic. | |

**User's choice:** Root app/index.tsx redirect file
**Notes:** Confirmed `Stack.Protected` from ROADMAP was shorthand for the guard concept, not an Expo Router API.

---

### Navigation Guard — Startup restore behavior

| Option | Description | Selected |
|--------|-------------|----------|
| Hold the splash screen | SplashScreen.preventAutoHideAsync() on mount, hideAsync() after SecureStore resolves. index.tsx returns null while restoring. | ✓ |
| Show a blank screen briefly | Splash hides early; user sees white screen ~200-400ms. | |
| Show a loading spinner screen | ActivityIndicator while restoring; splash hides early. | |

**User's choice:** Hold the splash screen (no login flash)

---

## 401 Auto-Logout Behavior

| Option | Description | Selected |
|--------|-------------|----------|
| Silent clear-and-redirect | Token cleared via signOut(), router replaces to /(auth)/login. No message. | ✓ |
| Toast then redirect | Brief "Session expired" toast, then redirect after ~1.5s. | |
| Alert dialog | Native Alert.alert(), user taps OK, then redirect. | |

**User's choice:** Silent clear-and-redirect
**Notes:** MVP-appropriate; fast and clean.

---

### 401 — Interceptor access to signOut

| Option | Description | Selected |
|--------|-------------|----------|
| Wire interceptors inside useEffect in AuthContext | SessionProvider registers/ejects interceptors in useEffect; has closure access to signOut(). | ✓ |
| Module-level token ref + navigation ref | Export setTokenRef(fn) from api/client.ts; AuthContext calls it on mount. | |
| Event emitter | Interceptor emits a 401 event; AuthContext listens and calls signOut(). | |

**User's choice:** Wire interceptors inside useEffect in AuthContext

---

## Token Storage Shape

| Option | Description | Selected |
|--------|-------------|----------|
| Raw JWT string | Store just the token string. Simple: setItemAsync / getItemAsync / deleteItemAsync. | ✓ |
| {token, expiresAt} JSON | Serialize with expiry for client-side check. | |
| {token, email} JSON | Store email for quick display during restore. | |

**User's choice:** Raw JWT string
**Notes:** JWT has 30-day lifespan set by backend (Phase 3). Backend validates expiry. No need for client-side check.

---

### Token Storage — SecureStore key

| Option | Description | Selected |
|--------|-------------|----------|
| ridetogether_session_token | App-namespaced key, collision-safe. | ✓ |
| session_token | Shorter, common. | |
| auth_token | Generic convention. | |

**User's choice:** ridetogether_session_token

---

## Claude's Discretion

- `tokenRef` pattern for keeping Axios interceptor access to latest token without re-registration — Claude's implementation choice confirmed acceptable.
- `isRestoring` as an internal-only state (not on hook surface) — Claude's discretion.

## Deferred Ideas

- Boolean helpers (`isLoading`, `isAuthenticated`) on `useSession` — Phase 5 can revisit.
- Decoded user object on context — Phase 5+ screens should use `GET /auth/me` + TanStack Query.
- Biometric auth and refresh token rotation — explicitly out of scope per REQUIREMENTS.md.

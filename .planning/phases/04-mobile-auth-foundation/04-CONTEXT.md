# Phase 4: Mobile Auth Foundation - Context

**Gathered:** 2026-04-28
**Status:** Ready for planning

<domain>
## Phase Boundary

Build the session infrastructure layer that all auth screens (Phases 5–7) depend on:
`SessionProvider` backed by `expo-secure-store`, an `app/index.tsx` navigation guard,
Axios request + response interceptors wired to the session, and splash screen held during
token restore. No login/register screens (Phase 5). No social auth (Phases 6–7).

</domain>

<decisions>
## Implementation Decisions

### Auth State Architecture
- **D-01:** `SessionProvider` and `AuthContext` live in a standalone file: `mobile/src/context/AuthContext.tsx`. This file exports `AuthContext`, `SessionProvider`, and `useSession` hook.
- **D-02:** `SessionProvider` wraps the entire app in `app/_layout.tsx` — it is the outermost provider (outer of `QueryClientProvider`).
- **D-03:** `useSession` exposes exactly three things: `{ token: string | null, signIn(token: string): void, signOut(): void }`. No decoded user object, no `isLoading` boolean in the public API.
- **D-04:** `isRestoring` (whether SecureStore async read is in progress) is internal to `SessionProvider`. It is used to hold the splash screen but not exposed via the hook.

### Navigation Guard
- **D-05:** Use a root `app/index.tsx` redirect file (standard Expo Router pattern). It reads `useSession()` and calls `router.replace('/(auth)/login')` or `router.replace('/(tabs)')`. It renders `null` while restoring.
- **D-06:** The guard must NOT redirect until `isRestoring` is false. During restore, `app/index.tsx` returns `null` so the splash screen remains visible.

### Splash Screen Strategy
- **D-07:** `SessionProvider` calls `SplashScreen.preventAutoHideAsync()` on mount. After SecureStore `getItemAsync` resolves (whether it finds a token or not), `SplashScreen.hideAsync()` is called. This eliminates the login-flash on cold start with a valid token (AUTH-08).

### Axios Interceptors
- **D-08:** Both the request interceptor (inject Bearer token header) and the response interceptor (catch 401 → signOut) are registered inside a `useEffect` in `SessionProvider`. The effect has access to `signOut` by closure. Interceptors are ejected (via the returned `eject` IDs) in the effect cleanup.
- **D-09:** On 401: call `signOut()` immediately (clears token from SecureStore + state), then navigate to `/(auth)/login`. No toast, no dialog — silent redirect. This is sufficient for MVP.
- **D-10:** The request interceptor reads the current token from a `useRef<string | null>` (kept in sync with the `token` state) so it always injects the latest value without re-registering interceptors on every token change.

### Token Storage
- **D-11:** Store only the raw JWT string in SecureStore — no JSON envelope, no expiry timestamp. Backend validates expiry. JWT has 30-day lifespan (set in Phase 3).
- **D-12:** SecureStore key: `ridetogether_session_token`.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase requirements
- `.planning/REQUIREMENTS.md` — AUTH-05, AUTH-06, AUTH-08 are the requirements this phase satisfies
- `.planning/ROADMAP.md` §Phase 4 — success criteria (5 items) are the acceptance gates

### Phase 3 output (direct dependency)
- `.planning/phases/03-backend-auth-email-password/03-01-SUMMARY.md` — JWT lifespan (30d), token shape, AuthService API
- `.planning/phases/03-backend-auth-email-password/03-02-SUMMARY.md` — AuthController endpoint signatures: POST /auth/register, POST /auth/login, GET /auth/me

### Existing mobile code to integrate with
- `mobile/src/api/client.ts` — Axios `apiClient` instance; interceptor stubs already present (comments mark where Phase 4 wires in)
- `mobile/app/_layout.tsx` — Root layout; `SessionProvider` wraps this tree; `QueryClientProvider` already present
- `mobile/app/index.tsx` — Does not yet exist; Phase 4 creates this as the auth-aware redirect entry point
- `mobile/app/(auth)/login.tsx` — Stub; Phase 4 does NOT implement this screen (Phase 5 does)
- `mobile/app/(tabs)/index.tsx` — Stub tab; Phase 4 does NOT implement this screen

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `mobile/src/api/client.ts` — `apiClient` axios instance already configured with `baseURL`, timeout, and `Content-Type`. Phase 4 adds interceptors here (or wires them from AuthContext).
- `expo-splash-screen ~31.0.13` — already installed; `SplashScreen.preventAutoHideAsync()` / `hideAsync()` API available
- `expo-secure-store ~15.0.8` — already installed; `setItemAsync`, `getItemAsync`, `deleteItemAsync`

### Established Patterns
- Expo Router file-based routing with `(auth)` and `(tabs)` route groups already scaffolded
- `QueryClientProvider` in root `_layout.tsx` — `SessionProvider` goes outside it (session is more fundamental than queries)
- `@tanstack/react-query ^5.96.2` installed — Phase 4 does not use TanStack directly (it's for data fetching in later phases)

### Integration Points
- `app/_layout.tsx` — wrap `<Stack />` with `<SessionProvider>` as the outermost provider
- `app/index.tsx` — NEW file; this is the entry point Expo Router navigates to first; must redirect based on session
- `mobile/src/api/client.ts` — interceptors registered from `SessionProvider.useEffect`; the `apiClient` export does not change shape

</code_context>

<specifics>
## Specific Ideas

- The `token` ref pattern (D-10): use `useRef<string | null>` kept in sync with state via a second `useEffect`. The request interceptor reads `tokenRef.current` — this avoids stale closure issues without re-registering interceptors on every sign-in.
- The `isRestoring` state variable is `true` initially, flipped to `false` after `SecureStore.getItemAsync` resolves. Only after `isRestoring === false` does `app/index.tsx` fire the redirect.

</specifics>

<deferred>
## Deferred Ideas

- `isLoading` / `isAuthenticated` boolean helpers on `useSession` — useful for Phase 5+ screens but not needed for the foundation layer. Phase 5 discussion can revisit.
- Decoded user object on context (id, email, name) — Phase 5 screens that need to show user info should call `GET /auth/me` via TanStack Query rather than decoding the JWT client-side.
- Biometric auth (Face ID / Touch ID) — explicitly out of scope per REQUIREMENTS.md.
- Refresh token rotation — explicitly out of scope per REQUIREMENTS.md; 30-day JWT is sufficient for MVP.

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 4-Mobile Auth Foundation*
*Context gathered: 2026-04-28*

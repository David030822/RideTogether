# Phase 4: Mobile Auth Foundation - Research

**Researched:** 2026-05-04
**Domain:** React Native / Expo Router authentication session layer
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** `SessionProvider` and `AuthContext` live in a standalone file: `mobile/src/context/AuthContext.tsx`. This file exports `AuthContext`, `SessionProvider`, and `useSession` hook.
- **D-02:** `SessionProvider` wraps the entire app in `app/_layout.tsx` — it is the outermost provider (outer of `QueryClientProvider`).
- **D-03:** `useSession` exposes exactly three things: `{ token: string | null, signIn(token: string): void, signOut(): void }`. No decoded user object, no `isLoading` boolean in the public API.
- **D-04:** `isRestoring` (whether SecureStore async read is in progress) is internal to `SessionProvider`. It is used to hold the splash screen but not exposed via the hook.
- **D-05:** Use a root `app/index.tsx` redirect file (standard Expo Router pattern). It reads `useSession()` and calls `router.replace('/(auth)/login')` or `router.replace('/(tabs)')`. It renders `null` while restoring.
- **D-06:** The guard must NOT redirect until `isRestoring` is false. During restore, `app/index.tsx` returns `null` so the splash screen remains visible.
- **D-07:** `SessionProvider` calls `SplashScreen.preventAutoHideAsync()` on mount. After SecureStore `getItemAsync` resolves (whether it finds a token or not), `SplashScreen.hideAsync()` is called. This eliminates the login-flash on cold start with a valid token (AUTH-08).
- **D-08:** Both the request interceptor (inject Bearer token header) and the response interceptor (catch 401 → signOut) are registered inside a `useEffect` in `SessionProvider`. The effect has access to `signOut` by closure. Interceptors are ejected (via the returned `eject` IDs) in the effect cleanup.
- **D-09:** On 401: call `signOut()` immediately (clears token from SecureStore + state), then navigate to `/(auth)/login`. No toast, no dialog — silent redirect. This is sufficient for MVP.
- **D-10:** The request interceptor reads the current token from a `useRef<string | null>` (kept in sync with the `token` state) so it always injects the latest value without re-registering interceptors on every token change.
- **D-11:** Store only the raw JWT string in SecureStore — no JSON envelope, no expiry timestamp. Backend validates expiry. JWT has 30-day lifespan (set in Phase 3).
- **D-12:** SecureStore key: `ridetogether_session_token`.

### Claude's Discretion

None specified — all significant decisions are locked.

### Deferred Ideas (OUT OF SCOPE)

- `isLoading` / `isAuthenticated` boolean helpers on `useSession` — Phase 5+ can revisit.
- Decoded user object on context (id, email, name) — Phase 5 screens that need user info should call `GET /auth/me` via TanStack Query.
- Biometric auth (Face ID / Touch ID) — explicitly out of scope per REQUIREMENTS.md.
- Refresh token rotation — explicitly out of scope per REQUIREMENTS.md; 30-day JWT is sufficient for MVP.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| AUTH-05 | App remembers the user's session across app restarts without re-prompting for login | `expo-secure-store` `getItemAsync`/`setItemAsync` provides encrypted-at-rest persistence across restarts; verified API and key patterns |
| AUTH-06 | User is automatically redirected to login when session is expired or absent | `app/index.tsx` redirect guard + Axios 401 response interceptor → `signOut()` → `router.replace('/(auth)/login')` |
| AUTH-08 | App does not flash the login screen on startup when an authenticated session is already present | `SplashScreen.preventAutoHideAsync()` at module scope + `hideAsync()` after SecureStore resolves; `app/index.tsx` returns `null` while `isRestoring` is `true` |
</phase_requirements>

---

## Summary

Phase 4 builds the session infrastructure layer for a React Native app using Expo Router ~6.0.23 and Expo SDK ~54.0.33. All three requirements (AUTH-05, AUTH-06, AUTH-08) are addressed by three cooperating pieces: a `SessionProvider` backed by `expo-secure-store`, a root `app/index.tsx` navigation guard, and Axios interceptors wired from `SessionProvider`.

The standard Expo Router authentication pattern — documented at `docs.expo.dev/router/advanced/authentication` — uses a React Context with `useStorageState` (or equivalent SecureStore hook), a root layout `SessionProvider`, and conditional redirects. The CONTEXT.md decisions align precisely with this pattern but substitute a simpler, custom implementation in place of `useStorageState`: a direct `getItemAsync` call in a `useEffect` with `isRestoring` state, and a `useRef` for stale-closure-safe interceptor access. This is a well-established, production-grade approach.

A critical nuance: `SplashScreen.preventAutoHideAsync()` MUST be called at module scope (top-level, outside any React component or hook), not inside `useEffect`. The official docs state: "It is recommended to call this in global scope without awaiting, rather than inside React components or hooks, because otherwise this might be called too late." The CONTEXT.md decision D-07 says "on mount" — the correct implementation calls it at module scope in `AuthContext.tsx` and then calls `hideAsync()` after the async SecureStore read completes in the `useEffect`.

The installed `expo-router ~6.0.23` includes `Stack.Protected` (verified in node_modules build artifacts). The CONTEXT.md has locked the `index.tsx` redirect approach (D-05), so `Stack.Protected` is not used in this phase. The redirect approach is fully supported and the `Redirect` component / `router.replace()` both work correctly in Expo Router 6.

**Primary recommendation:** Implement `AuthContext.tsx` with module-scope `SplashScreen.preventAutoHideAsync()`, `useRef` token mirror for interceptors, and `isRestoring` internal state. The `app/index.tsx` guard returns `null` until `isRestoring === false`, then redirects. This is a deterministic, flash-free pattern with no dependency on library internals.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Token persistence | Mobile device (SecureStore) | — | Encrypted hardware-backed storage; token never leaves device |
| Session state management | React Context (SessionProvider) | — | All screens access session through context; single source of truth |
| Navigation guard | Expo Router (index.tsx) | — | File-based routing; index.tsx is the entry point Expo Router loads first |
| Auth header injection | Axios request interceptor | — | Cross-cutting concern; interceptors apply to all requests without per-screen config |
| 401 detection and sign-out | Axios response interceptor | React Context (signOut) | Interceptor detects, context executes the state change |
| Splash screen hold | SessionProvider (module scope + useEffect) | Expo SplashScreen API | Must be initiated at module load time, not inside React lifecycle |

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| expo-secure-store | ~15.0.8 (already installed) | Encrypted token persistence on device | Hardware-backed keystore on Android; Keychain on iOS; standard for mobile JWT storage |
| expo-splash-screen | ~31.0.13 (already installed) | Hold splash screen during async token restore | Prevents login flash; official Expo SDK package |
| expo-router | ~6.0.23 (already installed) | File-based navigation and redirect guard | Already the project's router; `app/index.tsx` pattern is its standard auth pattern |
| axios | ^1.14.0 (already installed) | HTTP client with interceptor support | Already in project; `apiClient` instance exists in `mobile/src/api/client.ts` |
| react / react-native | 19.1.0 / 0.81.5 | Component model, hooks | Project foundation |

[VERIFIED: npm registry] — versions confirmed from `mobile/package.json`

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @tanstack/react-query | ^5.96.2 (installed) | Data fetching for `GET /auth/me` | Phase 5+; Phase 4 does not use it |
| react-hook-form | ^7.72.1 (installed) | Form state management | Phase 5 login/register screens; not needed in Phase 4 |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| index.tsx redirect (D-05) | Stack.Protected | Stack.Protected (available in expo-router 6) is more declarative and handles history cleanup automatically, but D-05 is locked. The redirect pattern is fully adequate for this phase. |
| useRef token mirror (D-10) | Re-register interceptors on token change | Re-registration avoids the stale closure problem but causes interceptor accumulation bugs if effect cleanup is missed. The `useRef` pattern is safer. |
| Module-scope preventAutoHideAsync | SplashScreen.setOptions({ fade: true }) | The setOptions approach is a newer SDK 50+ feature but adds unnecessary complexity. preventAutoHideAsync + hideAsync is the standard approach. |

**Installation:** No installs required. All packages are already in `mobile/package.json` and `node_modules`.

**Version verification:** All versions confirmed from `mobile/package.json` — no stale training data.

---

## Architecture Patterns

### System Architecture Diagram

```
App cold start
      │
      ▼
module scope: SplashScreen.preventAutoHideAsync()
      │
      ▼
app/_layout.tsx mounts
      │  (SessionProvider is outermost)
      ▼
SessionProvider mounts
      │
      ├─ useEffect: SecureStore.getItemAsync('ridetogether_session_token')
      │       │
      │       ├─ found → setToken(value), setIsRestoring(false), SplashScreen.hideAsync()
      │       └─ not found → setToken(null), setIsRestoring(false), SplashScreen.hideAsync()
      │
      ├─ useEffect: register Axios interceptors (using tokenRef)
      │       └─ cleanup: eject both interceptors on unmount
      │
      └─ useEffect: sync tokenRef.current = token (stale closure prevention)
              │
              ▼
app/index.tsx mounts (inside SessionProvider tree)
      │
      ├─ isRestoring === true → return null (splash still visible)
      │
      ├─ isRestoring === false + token !== null → Redirect to /(tabs)
      │
      └─ isRestoring === false + token === null → Redirect to /(auth)/login


Runtime: Axios request interceptor
      │
      ├─ reads tokenRef.current
      └─ sets config.headers.Authorization = `Bearer ${tokenRef.current}`

Runtime: Axios response interceptor
      │
      └─ 401 response → signOut() → router.replace('/(auth)/login')
```

### Recommended Project Structure

```
mobile/
├── app/
│   ├── _layout.tsx          # Modified: add SessionProvider as outermost wrapper
│   ├── index.tsx            # NEW: auth-aware redirect entry point
│   ├── (auth)/
│   │   ├── login.tsx        # Stub only — Phase 5 implements screen
│   │   └── register.tsx     # Stub only — Phase 5 implements screen
│   └── (tabs)/
│       ├── _layout.tsx      # No changes
│       ├── index.tsx        # Stub only
│       └── profile.tsx      # Stub only
└── src/
    ├── context/
    │   └── AuthContext.tsx  # NEW: SessionProvider, AuthContext, useSession
    ├── api/
    │   └── client.ts        # Modified: interceptors wired from SessionProvider
    └── types/
        └── index.ts         # No changes needed
```

### Pattern 1: SessionProvider with isRestoring and useRef token mirror

**What:** React context provider that manages token state, persists to SecureStore, controls splash screen, and manages Axios interceptors.

**When to use:** Any time you need a session layer in an Expo Router app with SecureStore persistence and Axios.

**Example:**
```typescript
// Source: docs.expo.dev/router/advanced/authentication (adapted per D-03, D-04, D-07, D-08, D-10)
// File: mobile/src/context/AuthContext.tsx

import * as SecureStore from 'expo-secure-store';
import * as SplashScreen from 'expo-splash-screen';
import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { router } from 'expo-router';
import { apiClient } from '@/src/api/client';

// MUST be called at module scope — not inside a component or useEffect
// [CITED: docs.expo.dev/versions/latest/sdk/splash-screen]
SplashScreen.preventAutoHideAsync();

const SESSION_KEY = 'ridetogether_session_token';

type AuthContextType = {
  token: string | null;
  signIn: (token: string) => void;
  signOut: () => void;
};

export const AuthContext = createContext<AuthContextType | null>(null);

export function useSession(): AuthContextType {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useSession must be wrapped in a <SessionProvider />');
  return value;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const tokenRef = useRef<string | null>(null);

  // Keep ref in sync with state (avoids stale closure in interceptors)
  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  // Token restore on mount
  useEffect(() => {
    SecureStore.getItemAsync(SESSION_KEY)
      .then((stored) => {
        setToken(stored ?? null);
      })
      .finally(() => {
        setIsRestoring(false);
        SplashScreen.hideAsync();
      });
  }, []);

  const signIn = (newToken: string) => {
    setToken(newToken);
    SecureStore.setItemAsync(SESSION_KEY, newToken);
  };

  const signOut = () => {
    setToken(null);
    SecureStore.deleteItemAsync(SESSION_KEY);
  };

  // Register Axios interceptors — eject on unmount
  useEffect(() => {
    const reqId = apiClient.interceptors.request.use((config) => {
      if (tokenRef.current) {
        config.headers.Authorization = `Bearer ${tokenRef.current}`;
      }
      return config;
    });

    const resId = apiClient.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          signOut();
          router.replace('/(auth)/login');
        }
        return Promise.reject(error);
      }
    );

    return () => {
      apiClient.interceptors.request.eject(reqId);
      apiClient.interceptors.response.eject(resId);
    };
  }, []); // empty deps — signOut is stable, tokenRef is a ref

  return (
    <AuthContext.Provider value={{ token, signIn, signOut }}>
      {/* Pass isRestoring to children via separate mechanism or just render children */}
      {/* app/index.tsx accesses isRestoring indirectly: token===null + no redirect = still restoring */}
      {/* Better: expose isRestoring via a separate internal context or render gate */}
      {children}
    </AuthContext.Provider>
  );
}
```

**Critical note on isRestoring exposure:** D-04 says `isRestoring` is internal and not on the public hook. But `app/index.tsx` needs to know when restore is done (D-06). The cleanest approach is to include `isRestoring` in the context value but NOT re-export it from `useSession`. Instead, export a second internal hook `useSessionRestoring()` consumed only by `app/index.tsx`, OR pass `isRestoring` directly in the context value shape and have `app/index.tsx` consume `AuthContext` directly (not via `useSession`). The planner should specify the exact mechanism.

### Pattern 2: Navigation Guard (app/index.tsx)

**What:** Root entry point that reads session state and redirects imperatively. Returns `null` while restoring so splash screen holds.

**When to use:** Expo Router apps with async session restore — the index file is always loaded first.

**Example:**
```typescript
// Source: docs.expo.dev/router/reference/redirects (imperative pattern)
// File: mobile/app/index.tsx

import { useEffect } from 'react';
import { router } from 'expo-router';
import { useSession } from '@/src/context/AuthContext';

export default function Index() {
  const { token } = useSession();

  useEffect(() => {
    // Only redirect when restore is complete
    // token===null could mean "restoring" or "no token" — need isRestoring to distinguish
    router.replace(token ? '/(tabs)' : '/(auth)/login');
  }, [token]);

  // Returns null while restoring — splash screen remains visible
  return null;
}
```

**Note:** The `useEffect` + `router.replace()` pattern is preferred over `<Redirect>` component in `index.tsx` because `<Redirect>` mounts immediately and can trigger before the root layout has fully mounted. `useEffect` fires after render, ensuring the navigator is ready. [CITED: docs.expo.dev/router/basics/navigation — "triggering navigation via router.push() inside a useEffect can cause errors attempting to navigate before the Root Layout component is mounted" — use `useFocusEffect` or ensure root is mounted first].

### Pattern 3: Root Layout with SessionProvider outermost

**What:** `app/_layout.tsx` wraps `Stack` with `SessionProvider` as the outermost provider.

**When to use:** Whenever SessionProvider needs to be available to all screens including nested layouts.

**Example:**
```typescript
// Source: docs.expo.dev/router/advanced/authentication (Root Layout Integration)
// File: mobile/app/_layout.tsx (modified from current)

import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider } from '@/src/context/AuthContext';

const queryClient = new QueryClient();

export default function RootLayout() {
  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>
        <Stack screenOptions={{ headerShown: false }} />
      </QueryClientProvider>
    </SessionProvider>
  );
}
```

### Anti-Patterns to Avoid

- **`SplashScreen.preventAutoHideAsync()` inside useEffect or a component:** Will be called too late — splash screen may already have auto-hidden. Call at module scope in `AuthContext.tsx`. [CITED: docs.expo.dev/versions/latest/sdk/splash-screen]
- **`router.push()` or `<Redirect>` before root layout mounts:** Causes navigation errors. In `app/index.tsx`, use `router.replace()` inside `useEffect` (not at component body level) or ensure mount is complete. [CITED: docs.expo.dev/router/advanced/authentication]
- **Registering interceptors without ejecting them:** Causes interceptor accumulation across hot reloads — each reload adds another pair of interceptors. Always return cleanup from the `useEffect` that registers them. [CITED: axios/axios-docs — eject pattern]
- **Interceptor reading token from state directly via closure:** The state value is captured at the time the interceptor is registered, not at call time. Always read from `tokenRef.current` inside the interceptor function. [ASSUMED — standard React stale closure behavior]
- **Re-registering interceptors on every token change (empty dep array violation):** If the `useEffect` that registers interceptors has `token` in its deps array, it will eject and re-register on every sign-in. Use `useRef` to avoid this. [ASSUMED — based on standard React patterns]
- **Redirecting from `app/index.tsx` before `isRestoring` is false:** Causes login flash — the redirect fires immediately on mount with `token === null` (which is the initial state), before SecureStore has been checked. Must gate the redirect on `isRestoring === false`. [CITED: docs.expo.dev/router/advanced/authentication]

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Encrypted token storage | Custom AsyncStorage encryption | `expo-secure-store` | Uses OS keystore (Android) / Keychain (iOS); hardware-backed; already installed |
| Splash screen timing | setTimeout delays | `expo-splash-screen` preventAutoHideAsync + hideAsync | Deterministic, frame-accurate; setTimeout creates race conditions |
| HTTP auth headers | Per-screen header configuration | Axios request interceptor on `apiClient` | Single registration; zero per-screen code; already supported by installed axios |
| 401 session invalidation | Per-screen error handling | Axios response interceptor | Cross-cutting; interceptors handle it once for all requests |

**Key insight:** All four problems have mature solutions already installed. This phase is wiring, not building.

---

## Common Pitfalls

### Pitfall 1: Login Flash Due to Late `preventAutoHideAsync` Call

**What goes wrong:** `SplashScreen.preventAutoHideAsync()` is called inside `useEffect` or inside the component body. By the time React renders and the effect fires, the splash screen may have already auto-hidden. The app briefly shows the login screen (or the empty index screen) before redirecting.

**Why it happens:** The Expo splash screen auto-hides when the React Native view hierarchy mounts. `preventAutoHideAsync` must be called before that point — at module evaluation time, not during React's render cycle.

**How to avoid:** Call `SplashScreen.preventAutoHideAsync()` at the top level of `AuthContext.tsx`, outside any function or component. [CITED: docs.expo.dev/versions/latest/sdk/splash-screen]

**Warning signs:** Login screen flashes for <100ms on cold start, even with a valid stored token.

### Pitfall 2: Redirect Before Root Layout Mounts

**What goes wrong:** `app/index.tsx` calls `router.replace()` synchronously in the component body (not in a `useEffect`), or uses `<Redirect>` which mounts immediately. Expo Router throws an error: "cannot navigate before root layout mounts."

**Why it happens:** Expo Router's navigator must be initialized before any navigation can occur. The root layout (`_layout.tsx`) initializes the navigator. If `index.tsx` fires a navigation before `_layout.tsx` has fully rendered, the navigator is not ready.

**How to avoid:** Use `router.replace()` inside a `useEffect` in `app/index.tsx`, not in the component body. [CITED: docs.expo.dev/router/basics/navigation]

**Warning signs:** `Error: Attempted to navigate before mounting the Root Layout component.` on cold start.

### Pitfall 3: Stale Token in Axios Request Interceptor

**What goes wrong:** The request interceptor always injects `null` or the initial empty token, even after the user signs in. API calls get rejected with 401 even though the user is authenticated.

**Why it happens:** The interceptor function closes over the `token` variable at the time the `useEffect` runs (on mount, when `token` is `null`). State updates in React do not update the captured closure value.

**How to avoid:** Use `useRef<string | null>` synced with the token state. The interceptor reads `tokenRef.current` — refs are mutable containers, not captured by closure. [CITED: React docs — useRef is not captured by closures]

**Warning signs:** API calls fail with 401 immediately after login, but the token is correctly stored in SecureStore.

### Pitfall 4: Interceptor Accumulation on Hot Reload

**What goes wrong:** During development, hot reloads cause the `useEffect` to run again, registering new interceptors without ejecting old ones. After a few reloads, each API request has 3–4+ interceptors injecting duplicate headers or calling `signOut` multiple times.

**Why it happens:** `useEffect` cleanup is only called on component unmount, not on hot reload in some configurations. New interceptor IDs are allocated each time `use()` is called; old ones pile up.

**How to avoid:** Always return a cleanup function from the interceptor `useEffect` that calls `eject` on both interceptor IDs. [CITED: axios/axios-docs — eject pattern]

**Warning signs:** Multiple `Authorization` headers in network requests, or `signOut` called multiple times on a single 401 response.

### Pitfall 5: `isRestoring` Not Exposed to `app/index.tsx`

**What goes wrong:** `app/index.tsx` cannot distinguish "restore in progress, token will arrive" from "restore complete, no token." It redirects to login immediately on mount (when token is `null` initially), causing login flash even when a valid token exists.

**Why it happens:** D-04 hides `isRestoring` from the public `useSession()` API. But `app/index.tsx` needs it to gate the redirect.

**How to avoid:** Expose `isRestoring` in the context value but not via the `useSession()` hook. Options: (a) export a separate `useSessionRestoring()` internal hook; (b) have `app/index.tsx` consume `AuthContext` directly; (c) include `isRestoring` in the value but document it as internal. The planner must pick one approach — all are valid.

**Warning signs:** Login screen flashes for ~50–200ms on cold start with a valid stored token.

---

## Code Examples

### expo-secure-store: Read / Write / Delete

```typescript
// Source: context7.com/expo/expo (verified against SDK 54 docs)
import * as SecureStore from 'expo-secure-store';

// Store
await SecureStore.setItemAsync('ridetogether_session_token', jwtString);

// Read (returns null if key not found)
const token = await SecureStore.getItemAsync('ridetogether_session_token');

// Delete
await SecureStore.deleteItemAsync('ridetogether_session_token');
```

### expo-splash-screen: Module-scope prevent + async hide

```typescript
// Source: docs.expo.dev/versions/latest/sdk/splash-screen (SDK 54)
import * as SplashScreen from 'expo-splash-screen';

// At module scope — NOT inside a component or useEffect
SplashScreen.preventAutoHideAsync();

// After async work is done (inside useEffect .finally):
SplashScreen.hideAsync();
```

### Axios interceptors: register + eject in useEffect

```typescript
// Source: axios/axios-docs (context7.com/axios/axios-docs)
useEffect(() => {
  const reqId = apiClient.interceptors.request.use((config) => {
    if (tokenRef.current) {
      config.headers.Authorization = `Bearer ${tokenRef.current}`;
    }
    return config;
  });

  const resId = apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        // handle 401
      }
      return Promise.reject(error);
    }
  );

  return () => {
    apiClient.interceptors.request.eject(reqId);
    apiClient.interceptors.response.eject(resId);
  };
}, []); // empty deps — token read via ref, not closure
```

### useRef token sync pattern

```typescript
// Source: [ASSUMED] — standard React stale closure avoidance pattern
const tokenRef = useRef<string | null>(null);

// Sync ref with state — separate useEffect
useEffect(() => {
  tokenRef.current = token;
}, [token]);
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| AsyncStorage (unencrypted) | expo-secure-store | Expo SDK 33+ | Hardware-backed encryption; mandatory for auth tokens |
| Manual loading states in every screen | isRestoring + splash screen hold | Expo Router 2+ | Zero login flash; single source of truth |
| Global axios.defaults.headers | Axios request interceptors per instance | Axios 0.x → 1.x | Instance-scoped; no global state pollution |
| Stack.Screen `redirect` prop | index.tsx redirect file OR Stack.Protected | Expo Router 3+ | index.tsx is simpler for single-level auth; Stack.Protected better for nested |
| SplashScreen.hide() | SplashScreen.hideAsync() | expo-splash-screen SDK 50+ | Async; cleaner error handling |

**Deprecated/outdated:**
- `SplashScreen.hide()` (sync): Still works in SDK 54 but `hideAsync()` is preferred. [CITED: expo-splash-screen README]
- `@react-native-async-storage/async-storage` for tokens: Not encrypted; do not use for JWT storage.
- `axios.defaults.headers.common['Authorization']`: Global mutation; use instance interceptors instead.

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The request interceptor reading from `tokenRef.current` (not state closure) avoids stale value injection | Architecture Patterns — Pattern 1, Pitfall 3 | If refs also have stale behavior in some React Native runtime edge case, tokens would not be injected. Risk is LOW — refs are a standard React pattern |
| A2 | Re-registering interceptors only on unmount (empty dep array) is safe even when `signOut` (a function) is referenced in the closure | Architecture Patterns — Pattern 1 | If `signOut` identity changes (e.g., due to parent re-render), the closure would hold an old reference. Risk is LOW — `signOut` is defined in the same component, stable across renders |
| A3 | `router.replace()` inside `useEffect` in `index.tsx` is safe after root layout mounts | Common Pitfalls — Pitfall 2 | The Expo Router docs warn about navigation before mount but `useEffect` fires after render, so the root layout should be ready. Risk is LOW for `useEffect` usage |

---

## Open Questions (RESOLVED)

1. **How does `isRestoring` reach `app/index.tsx`?**
   - What we know: D-04 says `isRestoring` is internal to `SessionProvider` and not on the public `useSession()` API.
   - What's unclear: The mechanism by which `app/index.tsx` knows restore is complete. Three valid options: (a) internal hook, (b) direct context consumption, (c) sentinel value (token is a distinct `undefined` vs `null` to signal "restoring").
   - Recommendation: The planner should pick option (b) — `app/index.tsx` imports `AuthContext` directly and reads `isRestoring` from context value — while `useSession()` only exposes the public API. This keeps the contract of D-03/D-04 without adding complexity.

2. **Should `signIn` await the SecureStore write before returning?**
   - What we know: Current pattern calls `SecureStore.setItemAsync` without awaiting it (fire-and-forget). The token state updates synchronously.
   - What's unclear: If the app crashes between `setToken()` and the async `setItemAsync` completing, the session would be lost.
   - Recommendation: For MVP, fire-and-forget is acceptable. The 30-day JWT window makes mid-write crashes a negligible concern. The planner does not need to address this.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| expo-secure-store | Token persistence (AUTH-05) | Yes | ~15.0.8 | — |
| expo-splash-screen | Login flash prevention (AUTH-08) | Yes | ~31.0.13 | — |
| expo-router | Navigation guard (AUTH-06) | Yes | ~6.0.23 | — |
| axios | Request/response interceptors (AUTH-06) | Yes | ^1.14.0 | — |
| Node.js | Development runtime | Yes | v22.22.1 | — |
| npx / Expo CLI | Running the dev server | Yes | 10.9.4 | — |

**Missing dependencies with no fallback:** None — all required packages are installed.

**Missing dependencies with fallback:** None.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | None installed in mobile project — no jest.config.*, no test scripts in package.json |
| Config file | None — Wave 0 must create |
| Quick run command | `cd mobile && npx jest --testPathPattern=AuthContext --passWithNoTests` (after Wave 0) |
| Full suite command | `cd mobile && npx jest` (after Wave 0) |

**Note:** The mobile project has no test infrastructure. All test files in `node_modules` belong to dependencies. The `package.json` scripts contain only `start`, `android`, `ios`, `web`, `lint`, `reset-project` — no `test` script. This means the primary validation for Phase 4 is manual device/simulator testing against the 5 success criteria in the ROADMAP.

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AUTH-05 | Token persists across app restart | Manual/E2E | Requires device; no automation feasible in Phase 4 | No test file |
| AUTH-06 | 401 response triggers signOut + redirect | Unit (interceptor logic) | `npx jest --testPathPattern=AuthContext` | No — Wave 0 gap |
| AUTH-08 | No login flash on cold start with valid token | Manual | Requires device/simulator observation | No test file |

### Sampling Rate

- **Per task commit:** TypeScript compile check: `cd mobile && npx tsc --noEmit`
- **Per wave merge:** TypeScript compile + manual smoke test on simulator
- **Phase gate:** All 5 ROADMAP success criteria verified on iOS simulator before `/gsd-verify-work`

### Wave 0 Gaps

- [ ] `mobile/jest.config.js` — Jest config for React Native/Expo (requires `jest-expo` preset)
- [ ] `mobile/src/context/__tests__/AuthContext.test.ts` — unit test covering interceptor registration and 401 handling
- [ ] `"test": "jest"` script in `mobile/package.json`
- [ ] Framework install: `cd mobile && npm install --save-dev jest jest-expo @types/jest` if unit tests are in scope

**Pragmatic note:** Given the manual-only nature of AUTH-05 and AUTH-08 (both require a running device), and the MVP scope of the project, the planner may reasonably defer all unit tests to a later phase. The TypeScript compile check is the minimum automated gate.

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | No — Phase 4 stores/transmits tokens; does not perform authentication | — |
| V3 Session Management | Yes | expo-secure-store (hardware-backed encrypted storage); no token in AsyncStorage or localStorage |
| V4 Access Control | Yes | Navigation guard prevents access to `(tabs)` without token; server enforces JwtAuthGuard |
| V5 Input Validation | No — Phase 4 does not accept user input | — |
| V6 Cryptography | Delegated | expo-secure-store handles encryption via OS keystore/Keychain; do not implement custom crypto |

### Known Threat Patterns for Expo Router + JWT Session Layer

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Token stored in AsyncStorage (unencrypted) | Information Disclosure | Use expo-secure-store exclusively (D-11, D-12) |
| JWT decoded client-side to access user data | Tampering | Treat JWT as opaque string (D-03); never decode claims client-side for auth decisions |
| 401 not triggering sign-out (stale interceptor) | Elevation of Privilege | Eject interceptors on unmount; use `useRef` for token so interceptors stay registered (D-08, D-10) |
| Navigation guard bypassed if `isRestoring` check is missing | Elevation of Privilege | D-06: index.tsx returns null until isRestoring===false, preventing premature authenticated route access |
| Token leaked in Axios error logs | Information Disclosure | Axios error objects contain request config including headers; ensure no console.log of raw Axios errors in production |

---

## Sources

### Primary (HIGH confidence)

- `/expo/expo` (Context7) — `expo-secure-store` getItemAsync/setItemAsync/deleteItemAsync API verified
- `/websites/expo_dev` (Context7) — Expo Router authentication pattern (SessionProvider, useStorageState, SplashScreenController, redirect guard), splash screen module-scope requirement
- `docs.expo.dev/versions/latest/sdk/splash-screen` (WebFetch) — `preventAutoHideAsync()` must be called in global scope confirmed
- `docs.expo.dev/router/advanced/authentication/` (WebFetch) — SessionProvider + index.tsx redirect pattern confirmed
- `/axios/axios-docs` (Context7) — interceptors `use()` + `eject()` API verified
- `mobile/package.json` (filesystem read) — all package versions verified directly
- `mobile/node_modules/expo-router/build/views/Protected.d.ts` (filesystem read) — Stack.Protected TypeScript interface verified in installed package

### Secondary (MEDIUM confidence)

- `docs.expo.dev/router/advanced/protected/` (WebFetch) — Stack.Protected availability and behavior in expo-router 6 confirmed
- `docs.expo.dev/router/advanced/authentication-rewrites/` (WebFetch) — alternative redirect pattern with protected nested layout confirmed

### Tertiary (LOW confidence)

- Stale closure behavior of React state in Axios interceptors — standard React pattern documented in React docs but not specifically tested for this combination in this research session [ASSUMED]

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all packages verified from package.json and node_modules
- Architecture: HIGH — patterns sourced from official Expo Router auth docs and Context7
- Pitfalls: HIGH (3/5 verified), MEDIUM (2/5 — stale closure and ref behavior are well-established but tagged ASSUMED)
- Security controls: HIGH — expo-secure-store OS keystore behavior is documented

**Research date:** 2026-05-04
**Valid until:** 2026-06-04 (expo-router and expo-splash-screen are stable libraries; unlikely to change materially in 30 days)

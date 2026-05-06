---
phase: "04"
plan: "01"
subsystem: mobile-auth
tags: [auth, mobile, expo, securestore, splash, axios, interceptor, context]
dependency_graph:
  requires:
    - mobile/src/api/client.ts (apiClient axios instance)
    - expo-secure-store ~15.0.8
    - expo-splash-screen ~31.0.13
    - expo-router ~6.0.23
  provides:
    - mobile/src/context/AuthContext.tsx (SessionProvider, AuthContext, useSession)
    - SecureStore-backed JWT persistence under key 'ridetogether_session_token'
    - Axios Bearer token injection and 401-triggered signOut+redirect
  affects:
    - Plan 02 (consumes AuthContext + SessionProvider)
    - Plan 03 (consumes useSession for navigation guard in app/index.tsx)
tech_stack:
  added: []
  patterns:
    - React Context with module-scope SplashScreen guard
    - useRef token mirror for stale-closure-safe Axios interceptors
    - Empty-deps interceptor effect with cleanup eject
key_files:
  created:
    - mobile/src/context/AuthContext.tsx
  modified:
    - mobile/src/api/client.ts
decisions:
  - D-01: AuthContext.tsx exports AuthContext, SessionProvider, useSession as named exports
  - D-03: useSession exposes only token/signIn/signOut — no isRestoring, isLoading, or decoded user
  - D-04: isRestoring is internal to AuthContextType (not on useSession) so app/index.tsx reads AuthContext directly
  - D-07: SplashScreen.preventAutoHideAsync() at module scope (line 8, before any function/component)
  - D-08: Interceptors registered in SessionProvider useEffect with empty deps; ejected in cleanup
  - D-09: 401 response → signOut() → router.replace('/(auth)/login'); no UI feedback
  - D-10: useRef<string|null> mirrors token state via dedicated useEffect for stale-closure safety
  - D-11: Raw JWT string stored in SecureStore — no JSON envelope
  - D-12: SecureStore key is literal string 'ridetogether_session_token'
metrics:
  duration: "7 minutes"
  completed: "2026-05-04"
  tasks_completed: 2
  files_created: 1
  files_modified: 1
---

# Phase 04 Plan 01: Session State Core Summary

**One-liner:** SecureStore-backed SessionProvider with module-scope SplashScreen guard, useRef-mirrored Axios interceptors, and 401-triggered signOut redirect — three named exports (AuthContext, SessionProvider, useSession) as the stable contract for Plans 02–03.

---

## What Was Built

### Task 1: mobile/src/context/AuthContext.tsx (created)

A new file providing the complete session state contract for Phase 4.

**Exports (3 named exports — D-01):**
- `AuthContext` — React Context of type `AuthContextType | null` (includes `isRestoring` for direct consumption by `app/index.tsx`)
- `useSession()` — public hook returning `Omit<AuthContextType, 'isRestoring'>` = `{ token, signIn, signOut }` per D-03
- `SessionProvider` — provider component implementing all locked decisions

**Key implementation details:**

1. **Module-scope splash guard (D-07):** `SplashScreen.preventAutoHideAsync()` called at line 8 as a top-level statement before any function definition. This is the correct pattern per RESEARCH.md (prevents login flash on cold start with valid token).

2. **Token persistence (D-11, D-12):** `SecureStore.getItemAsync('ridetogether_session_token')` called in a `useEffect([], [])` on mount. Both `setIsRestoring(false)` and `SplashScreen.hideAsync()` run in the `.finally()` block regardless of whether a token was found.

3. **Ref mirror for interceptors (D-10):** A dedicated `useEffect(() => { tokenRef.current = token; }, [token])` keeps the ref in sync. The Axios request interceptor reads `tokenRef.current` directly — never the closed-over `token` state variable. This avoids stale-closure Elevation of Privilege (T-04-03).

4. **Interceptor lifecycle (D-08):** Both interceptors registered in a single `useEffect([], [])` on mount. Returns a cleanup function that calls `apiClient.interceptors.request.eject(reqId)` and `apiClient.interceptors.response.eject(resId)`. Prevents interceptor accumulation across hot reloads (T-04-04).

5. **401 handling (D-09):** Response interceptor checks `error.response?.status === 401`, calls `signOut()` (clears SecureStore + state), then `router.replace('/(auth)/login')`. Re-throws via `Promise.reject(error)`.

6. **No JWT decoding (T-04-02):** Token treated as opaque string per D-03. No `jwt-decode`, `jose`, or decoded user fields.

### Task 2: mobile/src/api/client.ts (modified)

Comment-only change. The two stale placeholder lines:
```
// Token interceptor wired in Phase 2 (requires expo-secure-store)
// Response error interceptor (401 → logout) wired in Phase 2
```
replaced with a single pointer comment:
```
// Interceptors are registered in SessionProvider (mobile/src/context/AuthContext.tsx)
```

No behavioral change — `apiClient` axios instance shape is identical.

---

## Contract for Plan 02

Plan 02 consumes this plan's output as follows:

```typescript
// Mounting the provider (app/_layout.tsx):
import { SessionProvider } from '@/src/context/AuthContext';
// Wraps entire app tree as outermost provider

// Navigation guard (app/index.tsx):
import { useContext } from 'react';
import { AuthContext } from '@/src/context/AuthContext';
const ctx = useContext(AuthContext);
const isRestoring = ctx?.isRestoring ?? true;   // holds null render during restore
const token = ctx?.token ?? null;               // drives redirect decision

// Screens/hooks that need auth actions:
import { useSession } from '@/src/context/AuthContext';
const { token, signIn, signOut } = useSession();
```

---

## Decision Traceability

| Decision | Status | Notes |
|----------|--------|-------|
| D-01: File location + exports | Enforced | File at `mobile/src/context/AuthContext.tsx`; 3 named exports |
| D-03: useSession shape | Enforced | Returns `Omit<AuthContextType, 'isRestoring'>` |
| D-04: isRestoring internal | Enforced | On context value type; stripped from hook |
| D-07: Module-scope splash guard | Enforced | Line 8, before any function |
| D-08: Interceptors in SessionProvider | Enforced | useEffect with empty deps + cleanup |
| D-09: 401 silent redirect | Enforced | No toast/dialog |
| D-10: useRef token mirror | Enforced | Dedicated useEffect + tokenRef |
| D-11: Raw JWT storage | Enforced | No JSON envelope |
| D-12: SecureStore key | Enforced | `'ridetogether_session_token'` |

---

## Verification Results

All plan-level checks passed:

| Check | Result |
|-------|--------|
| `tsc --noEmit` | Exit 0 |
| Module-scope ordering (awk) | PASSED |
| 3 named exports | 3 |
| No isLoading/isAuthenticated/decodedUser/jwt-decode/jose | No matches |
| Phase 2 references removed from client.ts | 0 |
| preventAutoHideAsync count | 1 |
| ridetogether_session_token count | 1 (constant) |
| interceptors.request.eject count | 1 |
| interceptors.response.eject count | 1 |
| router.replace('/(auth)/login') count | 1 |

---

## Commits

| Task | Commit | Description |
|------|--------|-------------|
| Task 1 | c801255 | feat(04-01): add SessionProvider, AuthContext, and useSession to AuthContext.tsx |
| Task 2 | d86e4cb | chore(04-01): remove stale Phase 2 placeholder comments from client.ts |

---

## Deviations from Plan

None — plan executed exactly as written.

The node_modules symlink was created (`mobile/node_modules -> /Users/.../RideTogether/mobile/node_modules`) to enable tsc verification in the worktree environment. This is an environment setup concern, not a code deviation; it is not committed to git.

---

## Known Stubs

None. The AuthContext.tsx is fully wired with real SecureStore, SplashScreen, and Axios interceptor calls. The `client.ts` modification is comment-only.

---

## Threat Flags

No new threat surface introduced beyond what was documented in the plan's `<threat_model>`. All STRIDE threats T-04-01 through T-04-04 are mitigated by the implementation. T-04-05 (bearer token in error logs) and T-04-06 (fire-and-forget SecureStore write) are accepted for MVP scope as documented.

---

## Self-Check: PASSED

| Item | Status |
|------|--------|
| mobile/src/context/AuthContext.tsx | FOUND |
| mobile/src/api/client.ts | FOUND |
| 04-01-SUMMARY.md | FOUND |
| Commit c801255 | FOUND |
| Commit d86e4cb | FOUND |

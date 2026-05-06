---
phase: 04-mobile-auth-foundation
reviewed: 2026-05-05T00:00:00Z
depth: standard
files_reviewed: 4
files_reviewed_list:
  - mobile/app/_layout.tsx
  - mobile/app/index.tsx
  - mobile/src/api/client.ts
  - mobile/src/context/AuthContext.tsx
findings:
  critical: 2
  warning: 6
  info: 0
  total: 8
status: issues_found
---

# Phase 4: Code Review Report

**Reviewed:** 2026-05-05
**Depth:** standard
**Files Reviewed:** 4
**Status:** issues_found

## Summary

Reviewed the four files comprising the Phase 4 mobile auth foundation: `SessionProvider` (AuthContext.tsx), the Axios API client (client.ts), the root layout wiring (_layout.tsx), and the auth-aware redirect entry point (index.tsx).

The overall architecture is sound — SecureStore for token persistence, a `tokenRef` to avoid stale closures in the Axios interceptor, and splash-screen gating of redirects. However, two blockers exist: the 401 interceptor will fire on unauthenticated requests (login/register responses) and trigger a navigation call that can corrupt the router state, and `signIn`/`signOut` fire-and-forget their SecureStore writes with no error handling, creating scenarios where persisted state diverges from in-memory state. Additionally, the HTTP fallback in the API client would transmit JWTs in cleartext if the env var is not set.

---

## Critical Issues

### CR-01: 401 interceptor fires on login/register screens, causing navigation loop or blank screen

**File:** `mobile/src/context/AuthContext.tsx:80-89`

**Issue:** The response error interceptor triggers unconditionally on any HTTP 401 response — including from the login and registration endpoints themselves, which return 401 for wrong credentials. At that point `tokenRef.current` is `null`, `signOut()` is a silent no-op, but `router.replace('/(auth)/login')` is still called. If the user is already on the login screen, Expo Router will process a `replace` to the current route, which depending on the router version produces a navigation loop, a blank screen, or a stale stack entry. There is no guard checking whether the user is already unauthenticated before triggering the redirect.

**Fix:**
```ts
(error) => {
  if (error.response?.status === 401 && tokenRef.current) {
    // Only auto-logout when there was an active session
    signOut();
    router.replace('/(auth)/login');
  }
  return Promise.reject(error);
},
```
Adding `&& tokenRef.current` gates the redirect: a 401 on an unauthenticated request (login attempt with wrong password) is rejected normally so the calling screen can display an error message, while a 401 during an authenticated session correctly triggers logout.

---

### CR-02: `signOut` fire-and-forget can resurrect a "logged out" session on next cold start

**File:** `mobile/src/context/AuthContext.tsx:65-68`

**Issue:** `SecureStore.deleteItemAsync(SESSION_KEY)` returns a Promise that is neither awaited nor given a `.catch` handler. If the delete fails (e.g., keystore busy, I/O error), the in-memory `token` is set to `null` (user appears logged out), but the token remains in SecureStore. On the next cold start, `getItemAsync` succeeds and re-hydrates the stale token, silently resurrecting the session the user explicitly ended. This is a correctness bug — the persisted state diverges from the user's intent.

**Fix:**
```ts
const signOut = async (): Promise<void> => {
  setToken(null);
  try {
    await SecureStore.deleteItemAsync(SESSION_KEY);
  } catch (e) {
    // Log deletion failure; in-memory session is cleared regardless.
    // The stale token in SecureStore will be treated as valid on next launch
    // — acceptable only if the backend revokes it server-side.
    console.warn('[Auth] SecureStore.deleteItemAsync failed:', e);
  }
};
```
At minimum, log the failure so it is visible during development. For a more robust fix, consider also clearing the token from the Axios request header after `setToken(null)` by resetting `tokenRef.current = null` synchronously, since the `useEffect` sync to the ref is asynchronous.

---

## Warnings

### WR-01: `signIn` ignores SecureStore write errors, leaving token un-persisted silently

**File:** `mobile/src/context/AuthContext.tsx:59-63`

**Issue:** `SecureStore.setItemAsync(SESSION_KEY, newToken)` is called without `.catch` or `await`. If the write fails (storage quota exceeded, keystore error), the in-memory session is active for the current app session, but the token is never persisted. The next cold start will find nothing in SecureStore and redirect the user back to login — with no indication that anything went wrong. The failure is entirely silent.

**Fix:**
```ts
const signIn = async (newToken: string): Promise<void> => {
  setToken(newToken);
  try {
    await SecureStore.setItemAsync(SESSION_KEY, newToken);
  } catch (e) {
    console.warn('[Auth] SecureStore.setItemAsync failed:', e);
    // Consider surfacing an error to the UI here so the user knows
    // their session will not survive an app restart.
  }
};
```

---

### WR-02: `signIn` accepts empty string and malformed tokens without validation

**File:** `mobile/src/context/AuthContext.tsx:59`

**Issue:** `signIn` takes any `string` value with no validation. A caller passing `""`, `"null"`, or a truncated value will persist that garbage credential and then every API request will send `Authorization: Bearer ` (empty or bad value). The restore on next cold start will re-hydrate the bad token and index.tsx will navigate to `/(tabs)` as if the user is authenticated, causing all authenticated API calls to immediately 401.

**Fix:**
```ts
const signIn = (newToken: string): void => {
  if (!newToken || newToken.trim().length === 0) {
    console.warn('[Auth] signIn called with empty token — ignoring');
    return;
  }
  // ...rest of implementation
};
```
For stricter validation, check that `newToken` contains at least two `.` characters (basic JWT structure: `header.payload.signature`).

---

### WR-03: `getItemAsync` has no `.catch` — a keystore rejection leaves error unobserved

**File:** `mobile/src/context/AuthContext.tsx:48-57`

**Issue:** The restore `useEffect` chains `.then` and `.finally` but no `.catch`. On Android, the keystore can throw if the device just booted and the user has not yet entered their PIN (the keystore is locked). In that case the `.then` is skipped, `.finally` runs setting `isRestoring: false` and hiding the splash, and the token stays `null` — the user is silently sent to login. While the degraded behavior (send to login) is acceptable, the error is completely swallowed with no logging, making this failure mode invisible during debugging.

**Fix:**
```ts
SecureStore.getItemAsync(SESSION_KEY)
  .then((stored) => {
    setToken(stored ?? null);
  })
  .catch((e) => {
    console.warn('[Auth] Failed to restore session from SecureStore:', e);
    // token stays null — user will be directed to login
  })
  .finally(() => {
    setIsRestoring(false);
    SplashScreen.hideAsync();
  });
```

---

### WR-04: HTTP fallback in API client would transmit JWTs in cleartext

**File:** `mobile/src/api/client.ts:4`

**Issue:** `process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000'` falls back to a plain HTTP URL. If a production build is shipped with `EXPO_PUBLIC_API_URL` unset (misconfigured CI/CD, missing env file), all API traffic including `Authorization: Bearer <JWT>` headers will go over unencrypted HTTP. An attacker on the same network can trivially intercept the token.

**Fix:**
```ts
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

// Add a build-time assertion to catch misconfigured production builds early:
if (!process.env.EXPO_PUBLIC_API_URL && process.env.NODE_ENV === 'production') {
  throw new Error('EXPO_PUBLIC_API_URL must be set in production builds');
}
```
Alternatively, change the fallback to `https://localhost:3000` (HTTPS even for local dev) so that accidentally shipping without the env var does not silently downgrade to HTTP.

---

### WR-05: `signOut` reference in the 401 interceptor closure is not stabilized

**File:** `mobile/src/context/AuthContext.tsx:72-96`

**Issue:** The interceptor `useEffect` has an empty dependency array (`[]`) and captures `signOut` from the component scope. `signOut` is a plain function expression re-created on every render — it is not wrapped in `useCallback`. The comment on line 96 asserts "signOut is stable in this scope," but this is incorrect: `signOut` is a new function reference each render. In the current implementation this happens to work because `signOut` only calls `setToken` (stable dispatcher) and `SecureStore.deleteItemAsync` (module-level stable). However, if `signOut` is ever modified to read any component state variable, the interceptor will silently call the stale version.

**Fix:**
Wrap `signOut` in `useCallback` to make the stability guarantee explicit:
```ts
const signOut = useCallback((): void => {
  setToken(null);
  SecureStore.deleteItemAsync(SESSION_KEY);
}, []); // setToken is stable; SecureStore is module-level
```
Or, use the same `ref` pattern used for `token`:
```ts
const signOutRef = useRef(signOut);
useEffect(() => { signOutRef.current = signOut; }, [signOut]);
// In interceptor: signOutRef.current()
```

---

### WR-06: `router.replace` in `index.tsx` called without guarding router mount state

**File:** `mobile/app/index.tsx:16`

**Issue:** `router.replace(...)` is called in a `useEffect` immediately after `isRestoring` becomes false. Expo Router's `router` object can be used before the root navigation container has fully mounted, in which case the call is silently dropped or throws depending on the Expo Router version. The canonical Expo Router fix is to gate imperative navigation calls on `useRootNavigationState().key` being defined.

**Fix:**
```tsx
import { useRootNavigationState } from 'expo-router';

export default function Index() {
  const ctx = useContext(AuthContext);
  const isRestoring = ctx?.isRestoring ?? true;
  const token = ctx?.token ?? null;
  const navState = useRootNavigationState();

  useEffect(() => {
    if (isRestoring) return;
    if (!navState?.key) return; // router not yet mounted
    router.replace(token ? '/(tabs)' : '/(auth)/login');
  }, [isRestoring, token, navState?.key]);

  return null;
}
```
This eliminates the race between component mount and navigation container readiness.

---

_Reviewed: 2026-05-05_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

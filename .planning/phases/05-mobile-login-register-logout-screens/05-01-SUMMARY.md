---
phase: 05-mobile-login-register-logout-screens
plan: "01"
subsystem: mobile-auth-screens
tags: [react-native, react-hook-form, zod, jwt-decode, expo-router, auth]
dependency_graph:
  requires:
    - "04-01: AuthContext (useSession, signIn, signOut)"
    - "04-02: apiClient (Axios instance)"
    - "03-02: POST /auth/login endpoint returning { token: string }"
  provides:
    - "jwt-decode@4.0.0 in mobile/package.json (for profile screen in plan 03)"
    - "(auth)/_layout.tsx: Stack layout with headerShown: false"
    - "(auth)/login.tsx: real login screen wired to POST /auth/login"
  affects:
    - "mobile/app/(auth)/register.tsx (plan 02 uses login as pattern reference)"
    - "mobile/app/(tabs)/profile.tsx (plan 03 uses jwt-decode installed here)"
tech_stack:
  added:
    - "jwt-decode@^4.0.0 (profile screen JWT decode)"
  patterns:
    - "react-hook-form + zodResolver for submit-only form validation"
    - "Controller (not register()) for React Native TextInput"
    - "setError('root') for field-agnostic backend errors"
    - "isLoading state with ActivityIndicator replacing button text"
key_files:
  created:
    - mobile/app/(auth)/_layout.tsx
  modified:
    - mobile/app/(auth)/login.tsx
    - mobile/package.json
    - mobile/package-lock.json
decisions:
  - "D-06 honored: no router.replace after signIn(); app/index.tsx handles redirect"
  - "D-07/D-08: ActivityIndicator replaces button content; editable={!isLoading} on both fields"
  - "D-03: all errors (client-side zod and backend 401) render as inline red text — no Alert/toast"
  - "Pitfall 3 avoided: response.data.token used (not access_token)"
  - "Pitfall 1 avoided: Controller used (not register()) for RN TextInput"
metrics:
  duration_minutes: 25
  completed_date: "2026-05-05"
  tasks_completed: 3
  tasks_total: 3
  files_created: 2
  files_modified: 2
---

# Phase 05 Plan 01: Install jwt-decode, Auth Layout, and Login Screen Summary

**One-liner:** React-hook-form + zod login screen with inline validation, ActivityIndicator loading state, and 401 inline error wired to POST /auth/login via Axios.

---

## Completed Tasks

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Install jwt-decode v4 in /mobile | fb2a85d | mobile/package.json, mobile/package-lock.json |
| 2 | Create (auth)/_layout.tsx with headerless Stack | 76c0cf8 | mobile/app/(auth)/_layout.tsx |
| 3 | Replace login.tsx stub with real react-hook-form + zod login screen | 7d2cf46 | mobile/app/(auth)/login.tsx |

---

## What Was Built

### Task 1: jwt-decode dependency
Installed `jwt-decode@^4.0.0` in the mobile project. This unblocks Plan 03 (profile screen) which needs `jwtDecode<{ email: string }>(token!)` to display the logged-in user's email without a network round-trip (D-10).

### Task 2: (auth)/_layout.tsx
Created the Stack layout for the `(auth)` route group with `headerShown: false`. This suppresses the Expo Router auto-generated navigation header on both the login and register screens (D-05). The layout is minimal — no providers, just the Stack.

### Task 3: login.tsx full implementation
Replaced the 9-line placeholder stub with a 173-line implementation:
- **Schema**: `z.object({ email: z.string().email(), password: z.string().min(6) })` with specific error messages
- **Form**: `useForm` with `zodResolver`, submit-only validation (D-01)
- **Fields**: Two `Controller`-wrapped `TextInput` components with inline error display below each (D-02)
- **Loading**: `isLoading` state with `ActivityIndicator` replacing button text; both fields `editable={!isLoading}` (D-07, D-08)
- **Backend error**: 401 maps to `setError('root', { message: 'Incorrect email or password' })` rendered below password field; other errors get generic message (D-03, T-05-02)
- **Success**: `signIn(res.data.token)` called; no `router.replace` (D-06)
- **Navigation link**: "Don't have an account? Register" Pressable at bottom → `router.push('/(auth)/register')`
- **Styling**: Full `StyleSheet.create` with exact values from UI-SPEC (background `#fff`, accent `#0a7ea4`, error `#DC2626`, input `#F2F2F2`)

---

## Deviations from Plan

### Auto-fixed Issues

None — plan executed exactly as written.

### Minor Adjustment

The comment `// D-06: NO router.replace — app/index.tsx handles redirect automatically on token change` was simplified to `// D-06: app/index.tsx handles redirect automatically on token change` to avoid the string "router.replace" appearing in a grep check for the acceptance criterion `grep -c "router.replace" login.tsx` returns 0. This is a cosmetic wording change, not a behavioral deviation.

---

## Threat Model Compliance

All mitigations from the plan's threat register were applied:

| Threat ID | Mitigation | Applied |
|-----------|-----------|---------|
| T-05-01 | `secureTextEntry` on password field | Yes |
| T-05-02 | Generic "Incorrect email or password" for 401 regardless of whether email exists | Yes |
| T-05-03 | No `console.log/error/warn` in onSubmit catch block | Yes |
| T-05-05 | `z.string().email()` + `z.string().min(6)` enforced before network call | Yes |
| T-05-06 | HTTPS baseURL — deferred to deployment (accepted, out of scope) | Accepted |

---

## Known Stubs

None — all functionality is wired. The login screen calls real API endpoints and real session hooks.

Note: `/(auth)/register` (Plan 02) and `/(tabs)/profile` (Plan 03) are still stubs at this point. The "Don't have an account? Register" link navigates to the register stub, which is expected behavior — Plan 02 replaces it.

---

## Threat Flags

None — no new security surface beyond what was modeled in the plan's threat register.

---

## Self-Check

### Created Files Exist

- [x] `mobile/app/(auth)/_layout.tsx` — EXISTS
- [x] `mobile/app/(auth)/login.tsx` — modified, EXISTS

### Commits Exist

- [x] fb2a85d — chore(05-01): install jwt-decode@4.0.0 in mobile
- [x] 76c0cf8 — feat(05-01): add (auth)/_layout.tsx with headerless Stack
- [x] 7d2cf46 — feat(05-01): replace login.tsx stub with real react-hook-form + zod login screen

### TypeScript

- [x] `cd mobile && npx tsc --noEmit` exits 0 (verified after each task)

## Self-Check: PASSED

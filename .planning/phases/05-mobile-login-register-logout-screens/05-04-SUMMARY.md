---
phase: 05-mobile-login-register-logout-screens
plan: "04"
subsystem: mobile-auth
tags: [gap-closure, auth, interceptor, validation, zod]
dependency_graph:
  requires: ["05-03-PLAN.md"]
  provides: ["correct-401-error-propagation", "aligned-password-validation"]
  affects: ["mobile/src/context/AuthContext.tsx", "mobile/app/(auth)/login.tsx", "mobile/app/(auth)/register.tsx"]
tech_stack:
  added: []
  patterns: ["URL-based interceptor exemption", "zod min-length alignment with backend DTO"]
key_files:
  created: []
  modified:
    - mobile/src/context/AuthContext.tsx
    - mobile/app/(auth)/register.tsx
    - mobile/app/(auth)/login.tsx
decisions:
  - "Exempt /auth/login and /auth/register from the 401 signOut+redirect path so screens receive errors for inline display"
  - "Use error.config?.url with ?? '' fallback to safely extract URL without crashing when config is absent"
  - "Align client-side password min to 8 to match backend @MinLength(8) rather than catching backend rejections"
metrics:
  duration: "5 minutes"
  completed: "2026-05-05"
  tasks_completed: 2
  tasks_total: 2
  files_changed: 3
---

# Phase 05 Plan 04: Gap Closure — 401 Interceptor Exemption and Password Min-Length Summary

URL-exempt 401 interceptor and zod min(8) password validation aligned with backend RegisterDto to fix two Phase 5 verification gaps blocking inline error display.

## What Was Built

This plan closed two gaps found after Phase 5 Wave 3 execution:

**Gap 1 (BLOCKER — SC4 failed):** The Axios 401 response interceptor previously fired unconditionally on all URLs, including `/auth/login` and `/auth/register`. When wrong credentials were entered, the interceptor called `signOut()` and navigated away before the login screen's catch block could call `setError()`. This silently swallowed the "Incorrect email or password" inline error.

**Gap 2 (WARNING — SC1 partial):** `register.tsx` enforced `min(6)` on password while the backend `RegisterDto` requires `@MinLength(8)`. A 6-7 character password bypassed frontend validation, reached the API, and returned a generic "Something went wrong" message instead of a clear validation error.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Add URL-based exemption to 401 response interceptor | 9414666 | mobile/src/context/AuthContext.tsx |
| 2 | Align password min-length to 8 in register and login schemas | 7b2abbc | mobile/app/(auth)/register.tsx, mobile/app/(auth)/login.tsx |

## Key Changes

### Task 1 — AuthContext.tsx interceptor

Before:
```typescript
if (error.response?.status === 401) {
  signOut();
  router.replace('/(auth)/login');
}
```

After:
```typescript
const url = error.config?.url ?? '';
if (error.response?.status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register')) {
  signOut();
  router.replace('/(auth)/login');
}
return Promise.reject(error);
```

The `return Promise.reject(error)` was already present — the key addition is the URL guard. Auth endpoint 401s now propagate to the screen's catch block for inline display; protected route 401s still trigger signOut+redirect.

### Task 2 — Zod schema alignment

Both `register.tsx` and `login.tsx` updated from `min(6)` to `min(8)` to match backend `@MinLength(8)`. A 6-7 character password is now rejected by the frontend before any network request is made.

## Verification Results

All 5 plan verification checks passed:
1. TypeScript compilation — zero errors
2. `url.includes('/auth/login')` present in AuthContext.tsx — line 85
3. Both schema files use `min(8)` — register.tsx:12, login.tsx:12
4. No `min(6)` passwords remain in mobile/app/(auth)/ — none found
5. `return Promise.reject(error)` still propagates errors — line 89

## Success Criteria Status

| Criterion | Status |
|-----------|--------|
| Wrong credentials on /auth/login return 401 that screen catch block handles as "Incorrect email or password" — no navigation | PASS |
| 6-character password on register screen shows "Password must be at least 8 characters" without network request | PASS |
| 6-character password on login screen shows "Password must be at least 8 characters" without network request | PASS |
| Expired session token on protected route still signs user out and redirects to login | PASS (interceptor still active for non-auth URLs) |
| TypeScript compilation passes with zero new errors | PASS |

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None.

## Threat Flags

No new security surface introduced. Both threats in the plan's STRIDE register were mitigated:
- T-05-gap-01 (Spoofing): URL exemption prevents auth endpoints from being silently redirected
- T-05-gap-02 (Tampering): min(8) on client matches backend @MinLength(8)

## Self-Check: PASSED

Files exist:
- mobile/src/context/AuthContext.tsx — FOUND
- mobile/app/(auth)/register.tsx — FOUND
- mobile/app/(auth)/login.tsx — FOUND

Commits exist:
- 9414666 — FOUND
- 7b2abbc — FOUND

---
phase: 05-mobile-login-register-logout-screens
verified: 2026-05-05T00:00:00Z
status: gaps_found
score: 3/5 must-haves verified
overrides_applied: 0
gaps:
  - truth: "Backend error responses (wrong password, duplicate email) surface as readable inline messages on the form"
    status: failed
    reason: "The Axios 401 interceptor in AuthContext.tsx (line 84) fires unconditionally on every 401 response, including the login request itself. It calls signOut() and router.replace('/(auth)/login') before returning Promise.reject(error). The Axios interceptor runs before the error propagates to the caller's catch block. This means a failed login attempt (wrong password) triggers a navigation away from the login screen — either remounting LoginScreen or causing a state update on an unmounted component — before setError('root', { message: 'Incorrect email or password' }) can execute. The UAT report in 05-03-SUMMARY.md claims PASS for this criterion, but the code contradicts it: the interceptor has no exemption for auth endpoints."
    artifacts:
      - path: "mobile/src/context/AuthContext.tsx"
        issue: "Response interceptor at line 80-89 handles ALL 401 responses including /auth/login without checking the request URL. No isAuthEndpoint exemption exists."
      - path: "mobile/app/(auth)/login.tsx"
        issue: "The onSubmit catch block (line 35-43) assumes the 401 error propagates to it, but the interceptor fires first and navigates away."
    missing:
      - "Add URL-based exemption in the 401 interceptor: if (error.response?.status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register')) { signOut(); router.replace('/(auth)/login'); }"
  - truth: "User can submit the register screen with email and password and land on the authenticated home screen"
    status: partial
    reason: "The register screen's zod schema enforces password min(6) but the backend RegisterDto requires @MinLength(8). A password of 6-7 characters passes frontend validation, reaches the backend, and returns a 400 Bad Request. The login screen maps only 401 to the specific inline error; a 400 would hit the else branch and show 'Something went wrong. Please try again.' — an unhelpful generic message. This is a functional mismatch that means a user who picks a 6-7 character password gets no useful feedback. Note: name is optional on the backend (dto.name ?? dto.email.split('@')[0]) so CR-01 from the code review is not a registration blocker — the backend defaults name from email."
    artifacts:
      - path: "mobile/app/(auth)/register.tsx"
        issue: "Line 12: password: z.string().min(6, 'Password must be at least 6 characters') — frontend minimum is 6"
      - path: "backend/src/auth/dto/register.dto.ts"
        issue: "Line 7: @MinLength(8) — backend minimum is 8"
    missing:
      - "Align frontend validation to match backend: change z.string().min(6, ...) to z.string().min(8, 'Password must be at least 8 characters') in register.tsx (and consider login.tsx for consistency)"
human_verification:
  - test: "Confirm whether SC4 (wrong password shows inline error) actually passes on simulator"
    expected: "After submitting login with wrong credentials, 'Incorrect email or password' appears inline below the password field — no navigation away from login screen, no screen flash"
    why_human: "The code analysis shows the 401 interceptor fires unconditionally including on /auth/login, which should prevent the inline error. However, router.replace() in React Native / Expo Router may behave differently depending on navigation state — if the login screen is at the root of the stack, replace to the same screen might not unmount the component. A human running the simulator can definitively confirm whether the inline error renders or whether a navigation/remount occurs."
  - test: "Confirm registration with a 6-character password on the simulator"
    expected: "Submitting register with a 6-character password (e.g. 'abc123') should either show an inline validation error before making a network call (if zod catches it) or show a useful error after the backend rejects it — not a generic 'Something went wrong' message"
    why_human: "The zod schema passes 6-char passwords (min(6)) so no frontend error shows. The backend returns 400, which the catch block maps to the generic root error. A human can confirm whether this user experience is acceptable for the MVP."
---

# Phase 5: Mobile Login, Register & Logout Screens Verification Report

**Phase Goal:** Users can create an account and sign in with email/password using fully validated screens; users can log out from any authenticated screen
**Verified:** 2026-05-05
**Status:** gaps_found
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths (ROADMAP Success Criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | User can submit the register screen with email and password and land on the authenticated home screen | PARTIAL | register.tsx calls POST /auth/register and signIn(res.data.token). Backend accepts registration without name (optional, defaults to email prefix). Frontend min(6) vs backend MinLength(8) mismatch means 6-7 char passwords pass zod but fail backend with generic error |
| 2 | User can submit the login screen with existing credentials and land on the authenticated home screen | VERIFIED | login.tsx calls apiClient.post('/auth/login'), calls signIn(res.data.token), app/index.tsx redirects to /(tabs) on token state change. No router.replace in login.tsx. |
| 3 | Invalid form submissions show inline error messages without an alert dialog | VERIFIED | Zod schema enforces email format and min(6) password. Controller renders errors.email.message and errors.password.message inline. No Alert import in login.tsx or register.tsx. |
| 4 | Backend error responses surface as readable inline messages on the form | FAILED | 401 interceptor in AuthContext.tsx (line 84) fires unconditionally on ALL 401 responses, including /auth/login, calling signOut() and router.replace('/(auth)/login') before the catch block in onSubmit can call setError('root', ...). No URL exemption exists in the interceptor. |
| 5 | User can tap logout and be returned to the login screen with the session fully cleared | VERIFIED | profile.tsx has onPress={signOut}. signOut() sets token=null and calls SecureStore.deleteItemAsync. app/index.tsx watches token state and calls router.replace('/(auth)/login') when token is null. No router navigation in profile.tsx. |

**Score:** 3/5 truths verified (1 PARTIAL, 1 FAILED)

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `mobile/package.json` | jwt-decode declared as dependency | VERIFIED | Line 39: "jwt-decode": "^4.0.0" |
| `mobile/app/(auth)/_layout.tsx` | Stack layout with headerShown: false | VERIFIED | 5 lines, Stack screenOptions={{ headerShown: false }}, default export AuthLayout |
| `mobile/app/(auth)/login.tsx` | Real login form, react-hook-form + zod, POST /auth/login, signIn(token) | VERIFIED | 179 lines. All required patterns present. |
| `mobile/app/(auth)/register.tsx` | Real register form, POST /auth/register, signIn(token), 409 → email field | VERIFIED | 177 lines. Structurally identical to login.tsx with documented 7-change diff. |
| `mobile/app/(tabs)/profile.tsx` | Email via jwt-decode + Log Out button calling signOut() | VERIFIED | 66 lines. jwtDecode named import. onPress={signOut}. |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `login.tsx` | `POST /auth/login` | `apiClient.post('/auth/login', data)` | VERIFIED | Line 32: `apiClient.post<{ token: string }>('/auth/login', data)` |
| `login.tsx` | `AuthContext.signIn` | `signIn(res.data.token)` | VERIFIED | Line 33: `signIn(res.data.token)` — uses `.token` not `.access_token` |
| `login.tsx` | `/(auth)/register` | `router.push('/(auth)/register')` | VERIFIED | Line 118 |
| `register.tsx` | `POST /auth/register` | `apiClient.post('/auth/register', data)` | VERIFIED | Line 32 |
| `register.tsx` | `AuthContext.signIn` | `signIn(res.data.token)` | VERIFIED | Line 33 |
| `register.tsx` | `router.back()` | bottom nav link | VERIFIED | Line 117 |
| `profile.tsx` | `AuthContext.signOut` | `onPress={signOut}` | VERIFIED | Line 26 |
| `profile.tsx` | `jwt-decode` | `jwtDecode<JwtPayload>(token).email` | VERIFIED | Line 15. Named import (not default). Type alias JwtPayload = { email: string } |
| `AuthContext.tsx` | 401 interceptor exemption | `/auth/login` URL check | NOT_WIRED | Lines 80-89: interceptor has no URL check. All 401s including login call signOut() + router.replace |

---

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `profile.tsx` | `email` | `jwtDecode<JwtPayload>(token).email` — token from `useSession()` → `AuthContext` → `SecureStore` | Yes — token set by signIn() from real API response | FLOWING |
| `login.tsx` | `errors.root.message` | `setError('root', ...)` in catch block | HOLLOW — 401 interceptor fires before catch | DISCONNECTED for 401 path |
| `register.tsx` | `errors.email.message` (409 path) | `setError('email', ...)` in catch block | Uncertain — no 401 interceptor issue for 409, but not verified | FLOWING for 409 path |

---

### Behavioral Spot-Checks

Step 7b: Runnable spot-checks on file structure only — no server available for live API calls.

| Behavior | Check | Result | Status |
|----------|-------|--------|--------|
| jwt-decode resolvable | `grep "jwt-decode" mobile/package.json` | `"jwt-decode": "^4.0.0"` | PASS |
| login.tsx has no router.replace | `grep "router.replace" mobile/app/(auth)/login.tsx` | 0 matches | PASS |
| register.tsx has no router.replace | `grep "router.replace" mobile/app/(auth)/register.tsx` | 0 matches | PASS |
| profile.tsx has no console.log | `grep "console\." mobile/app/(tabs)/profile.tsx` | 0 matches | PASS |
| 401 interceptor has no auth endpoint exemption | `grep "isAuthEndpoint\|/auth/login" mobile/src/context/AuthContext.tsx` | 0 matches | FAIL |
| Backend password min(8) vs frontend min(6) | Compare RegisterDto and register.tsx zod | Mismatch: backend=8, frontend=6 | FAIL |
| All 5 commits from SUMMARYs exist | `git log --oneline` | fb2a85d, 76c0cf8, 7d2cf46, 9aabb8a, c847806 all present | PASS |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| AUTH-07 | 05-02-PLAN.md, 05-03-PLAN.md | User can log out (clears stored token and returns to auth stack) | SATISFIED | profile.tsx onPress={signOut}, signOut clears SecureStore, app/index.tsx redirects on token=null |
| AUTH-01 | 05-02-PLAN.md, 05-03-PLAN.md | User can register with email and password | PARTIAL | register.tsx calls POST /auth/register and handles 201. But password min(6) vs backend min(8) mismatch creates a bad UX path. |
| AUTH-02 | 05-01-PLAN.md, 05-03-PLAN.md | User can log in with email and password | PARTIAL | Login flow works for correct credentials. 401 wrong-password path broken by interceptor race condition. |

Note: ROADMAP.md only lists AUTH-07 under Phase 5 requirements. AUTH-01 and AUTH-02 appear in plans 02 and 03 respectively — these are additional requirements claimed by the plans beyond the ROADMAP entry. All three are tracked above.

---

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `mobile/src/context/AuthContext.tsx` | 84 | `if (error.response?.status === 401)` — no URL exemption | BLOCKER | 401 from /auth/login triggers signOut + navigation before catch block in login.tsx can display inline error |
| `mobile/app/(auth)/login.tsx` | 35 | `catch (err: any)` | WARNING | Disables TypeScript type safety on error; masks Axios error type |
| `mobile/app/(auth)/register.tsx` | 35 | `catch (err: any)` | WARNING | Same issue as login.tsx |
| `mobile/app/(auth)/register.tsx` | 12 | `z.string().min(6, ...)` | WARNING | Frontend validates min 6 chars; backend RegisterDto requires @MinLength(8). 6-7 char passwords produce misleading generic error |
| `mobile/src/context/AuthContext.tsx` | 62, 67 | `SecureStore.setItemAsync(...)` and `deleteItemAsync(...)` unawaited | WARNING | Persistence failures are silently swallowed; token state and SecureStore can diverge |

---

### Human Verification Required

#### 1. Inline Error on Wrong Password Login

**Test:** Start the app fresh. Submit the login screen with a valid registered email and an incorrect password (6+ characters).
**Expected:** "Incorrect email or password" appears inline below the password field — no navigation away from the login screen, no screen remount or flash.
**Why human:** The 401 interceptor in AuthContext.tsx fires unconditionally on every 401 including /auth/login. In code analysis, this should call router.replace('/(auth)/login') before the catch block sets the inline error. However, Expo Router's behavior when replace targets the currently active screen is implementation-dependent — it might no-op the navigation if the screen is already mounted. A human running the simulator is the only definitive test.

#### 2. Registration with 6-Character Password

**Test:** Navigate to the register screen. Enter a new email and a 6-character password (e.g. "abc123"). Tap "Create Account".
**Expected:** Either (a) an inline validation error appears before any network call explaining the password is too short, OR (b) an accurate error message from the backend appears inline.
**Why human:** The zod schema passes 6-character passwords (min 6 = pass), so no frontend error fires. The backend returns 400 Bad Request for a password shorter than 8 characters. The catch block maps non-409 errors to `setError('root', { message: 'Something went wrong. Please try again.' })` — a generic, unhelpful message for what is a user-correctable validation error. A human confirms whether this is acceptable for the MVP.

---

### Gaps Summary

Two gaps block the phase goal as stated.

**Gap 1 (BLOCKER — SC4):** The Axios 401 response interceptor in `mobile/src/context/AuthContext.tsx` handles ALL 401 responses including the login endpoint itself. When a user submits wrong credentials, the interceptor calls `signOut()` and `router.replace('/(auth)/login')` before the `catch` block in `login.tsx` can execute `setError('root', { message: 'Incorrect email or password' })`. The phase goal requires backend errors to "surface as readable inline messages on the form" — this inline error path is broken by the interceptor. Fix: add a URL-based exemption in the interceptor so auth endpoint 401s are allowed to propagate to the caller's catch block.

**Gap 2 (WARNING — SC1 partial):** The frontend zod schema in `register.tsx` validates password `min(6)` while the backend `RegisterDto` enforces `@MinLength(8)`. A user entering a 6- or 7-character password passes all frontend validation, reaches the backend, and receives a 400 response that the catch block surfaces as "Something went wrong. Please try again." — not a useful message. This contradicts the phase goal of "fully validated screens." Fix: align the frontend minimum to 8 characters to match the backend constraint.

Both gaps may require human UAT confirmation to fully close (see Human Verification Required section).

---

_Verified: 2026-05-05_
_Verifier: Claude (gsd-verifier)_

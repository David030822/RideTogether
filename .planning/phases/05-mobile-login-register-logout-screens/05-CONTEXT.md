# Phase 5: Mobile Login, Register & Logout Screens - Context

**Gathered:** 2026-05-05
**Status:** Ready for planning

<domain>
## Phase Boundary

Replace the two auth screen stubs (login.tsx, register.tsx) with real forms wired to the backend email/password endpoints. Add a minimal profile screen to the authenticated area that shows the user's email and a logout button. No social auth (Phases 6–7). No password reset or email verification (out of scope per REQUIREMENTS.md).

</domain>

<decisions>
## Implementation Decisions

### Form Validation
- **D-01:** Validation runs on submit only — no real-time feedback while typing. Errors appear after the user taps the button.
- **D-02:** Errors display inline, directly below the field that caused them (small red text). Not a top banner.
- **D-03:** Backend errors (wrong password, duplicate email) also display inline below the relevant field (or below the submit button if field-agnostic). No toast, no alert dialog — consistent with D-09 from Phase 4.

### Screen Navigation
- **D-04:** Login and Register are separate screens. Login is the default auth screen (`/(auth)/login`). Register is reached via a text link ("Don't have an account? Register →"). Register has a "Already have an account? ← Back" link.
- **D-05:** Add `(auth)/_layout.tsx` with `<Stack screenOptions={{ headerShown: false }} />`. This hides the auto-generated header on both auth screens and controls back-button behavior.
- **D-06:** After `signIn(token)`, do not call `router.replace` manually — `app/index.tsx` handles routing automatically once the token is set in AuthContext.

### Loading State
- **D-07:** While the API call is in-flight: disable all fields and the submit button. Replace button content with an `ActivityIndicator` (spinner). No text change — spinner only.
- **D-08:** Track loading with a local `useState<boolean>` (`isLoading`) inside each screen. Set true before the API call, false in the finally block.

### Logout Placement
- **D-09:** Logout lives in the profile tab (`/(tabs)/profile.tsx`). Replace the stub with a minimal screen: user's email address + a "Log Out" button. No other profile content in Phase 5.
- **D-10:** Get the user's email by decoding the JWT client-side using `jwt-decode`. No API call to GET /auth/me. Decode in the profile component: `const { email } = jwtDecode<{ email: string }>(token!)`.
- **D-11:** `jwt-decode` must be added as a dependency (`npm install jwt-decode` in `/mobile`).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase requirements
- `.planning/REQUIREMENTS.md` — AUTH-01 (register), AUTH-02 (login), AUTH-07 (logout) are the requirements this phase satisfies
- `.planning/ROADMAP.md` §Phase 5 — 5 success criteria are the acceptance gates

### Phase 3 output (backend endpoints)
- `.planning/phases/03-backend-auth-email-password/03-02-SUMMARY.md` — AuthController endpoint signatures: POST /auth/register and POST /auth/login (both return `{ access_token: string }`); error shapes (409 duplicate, 401 wrong credentials)

### Phase 4 output (session layer)
- `.planning/phases/04-mobile-auth-foundation/04-01-SUMMARY.md` — useSession() API: `{ token, signIn(token), signOut() }`; SecureStore key; navigation side-effects of signIn/signOut
- `.planning/phases/04-mobile-auth-foundation/04-CONTEXT.md` — D-03 (hook API), D-06 (index.tsx routing), D-09 (silent redirect, no UI on 401)

### Existing code to modify
- `mobile/app/(auth)/login.tsx` — stub to replace with real form
- `mobile/app/(auth)/register.tsx` — stub to replace with real form
- `mobile/app/(tabs)/profile.tsx` — stub to replace with email + logout button
- `mobile/src/context/AuthContext.tsx` — useSession() hook source; signIn/signOut API

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `useSession()` from `mobile/src/context/AuthContext.tsx` — exposes `{ token, signIn(token), signOut() }`; call `signIn(access_token)` after successful register/login, `signOut()` on logout tap
- `apiClient` from `mobile/src/api/client.ts` — pre-configured Axios instance; use for POST /auth/register and POST /auth/login

### Established Patterns
- No router.replace needed after signIn — `app/index.tsx` handles redirect automatically when token changes in AuthContext
- No toast/dialog on errors — inline text only (Phase 4 D-09 philosophy)
- `(auth)` and `(tabs)` route groups already scaffolded; files exist as stubs

### Integration Points
- `(auth)/_layout.tsx` — NEW file; add Stack with headerShown: false
- `mobile/app/(auth)/login.tsx` — replace stub; add email/password fields, inline errors, loading state, signIn call, link to register
- `mobile/app/(auth)/register.tsx` — replace stub; same form shape, signIn after successful register response
- `mobile/app/(tabs)/profile.tsx` — replace stub; decode JWT for email, render email + logout button

</code_context>

<specifics>
## Specific Ideas

- Login screen layout: fields stacked vertically, submit button below, "Don't have an account? Register →" text link at the bottom
- Register screen layout: same layout, "Already have an account? ← Back" text link (or use `router.back()`)
- Profile screen layout: centered, email text above a "Log Out" button

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 5-mobile-login-register-logout-screens*
*Context gathered: 2026-05-05*

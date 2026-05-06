# Phase 6: Google Sign-In (Full Stack) - Context

**Gathered:** 2026-05-06
**Status:** Ready for planning

<domain>
## Phase Boundary

Add Google Sign-In as a third auth method (alongside email/password). Mobile uses `@react-native-google-signin/google-signin` to get a Google idToken from the native account picker → sends `{ idToken }` to `POST /auth/google` → backend verifies with `google-auth-library` → issues app JWT → `signIn(token)` called (same Phase 4 API). No change to email/password auth, no Google API access from backend, no refresh token rotation. Android + iOS, EAS dev build only (not Expo Go).

Full Google Cloud Console setup is included in this phase (OAuth client IDs, SHA-1 fingerprint registration, google-services.json, GoogleService-Info.plist) — none of this is pre-configured.

</domain>

<decisions>
## Implementation Decisions

### Mobile Library
- **D-01:** Use `@react-native-google-signin/google-signin` (latest stable, v15+). Native module, EAS dev build required — not Expo Go. Best UX: native Google account picker.
- **D-02:** Google Cloud Console setup is part of this phase. All three SHA-1 fingerprints must be registered: debug keystore, EAS managed keystore, Expo Go (per ROADMAP success criterion 5). google-services.json (Android) and GoogleService-Info.plist (iOS) must be added to the mobile project.
- **D-03:** Mobile sends only `{ idToken: string }` to the backend. No serverAuthCode. The backend does not call Google APIs on behalf of the user.

### Button Placement and Style
- **D-04:** Google button appears on both `login.tsx` and `register.tsx`.
- **D-05:** Button position: below the existing email/password form, separated by a horizontal "─── or ───" divider. Email/password is the visual primary; Google is secondary.
- **D-06:** Use the pre-built `GoogleSigninButton` component from `@react-native-google-signin/google-signin`. Google-branded (white button with G logo and "Sign in with Google" text). Follows Google's branding guidelines.
- **D-07:** Loading state during Google sign-in: disable the Google button (same pattern as email/password loading state — `isLoading` local state, button disabled while in-flight). No spinner inside the GoogleSigninButton; disable it via its `disabled` prop.

### Account Linking
- **D-08:** If `POST /auth/google` receives an idToken whose email matches an existing email/password user: auto-link the accounts. Set `googleId` on the existing User document and issue a JWT. No error shown — transparent to the user. From that point, both email/password and Google sign-in work for that account.
- **D-09:** If the Google email does not match any existing user: create a new User document with `googleId` set and `passwordHash: null`. Name defaults to the Google profile's `displayName` if available, otherwise email prefix.

### Backend Endpoint
- **D-10:** Add `POST /auth/google` to the existing `AuthController`. No new controller file — same module, same file.
- **D-11:** Accept `GoogleSignInDto { idToken: string }` with class-validator `@IsString()` and `@IsNotEmpty()`.
- **D-12:** Verify the idToken using `google-auth-library`'s `OAuth2Client.verifyIdToken()`. Extract `email`, `sub` (Google user ID), and `name` from the verified payload.
- **D-13:** Pin `google-auth-library` version. Researcher should check Railway/Render's Node.js runtime version and pin accordingly (per STATE.md open decision).
- **D-14:** Return `{ token: string }` — same shape as `POST /auth/login` and `POST /auth/register`. Mobile calls `signIn(res.data.token)` identically.

### Error Handling
- **D-15:** If Google idToken verification fails (invalid, expired, wrong audience): return 401. Mobile catch block shows inline root error: "Google sign-in failed. Please try again." — same inline pattern as email/password errors (Phase 5 D-03).
- **D-16:** No special handling needed for the 401 interceptor — the `/auth/google` endpoint is an auth endpoint and should be exempted the same way as `/auth/login` and `/auth/register` (already done in Phase 5 fix).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase requirements
- `.planning/REQUIREMENTS.md` — AUTH-03 is the requirement this phase satisfies
- `.planning/ROADMAP.md` §Phase 6 — 5 success criteria are the acceptance gates; SC-5 (SHA-1 fingerprints) is a hard prerequisite for a working EAS build

### Session layer (Phase 4 output)
- `.planning/phases/04-mobile-auth-foundation/04-CONTEXT.md` — D-03 (signIn/signOut API), D-08/D-09 (Axios interceptors), D-11/D-12 (SecureStore key and JWT storage)
- `.planning/phases/04-mobile-auth-foundation/04-01-SUMMARY.md` — SessionProvider and useSession() implementation details

### Backend auth (Phase 3 output)
- `.planning/phases/03-backend-auth-email-password/03-01-SUMMARY.md` — User schema (googleId field already exists), AuthService patterns
- `.planning/phases/03-backend-auth-email-password/03-02-SUMMARY.md` — AuthController structure, DTO patterns, return shape `{ token: string }`

### Phase 5 fix (401 interceptor exemption)
- `.planning/phases/05-mobile-login-register-logout-screens/05-VERIFICATION.md` — fix applied in commit 9414666: /auth/login and /auth/register are already exempt; /auth/google must be added to the same exemption list

### Existing code to extend
- `backend/src/auth/auth.controller.ts` — add googleSignIn() method here
- `backend/src/auth/auth.service.ts` — add googleSignIn(idToken) service method; findOrCreate logic lives here
- `backend/src/auth/schemas/user.schema.ts` — googleId field already present; passwordHash is already nullable
- `mobile/app/(auth)/login.tsx` — add Google button below email form with "or" divider
- `mobile/app/(auth)/register.tsx` — add Google button in same position
- `mobile/src/context/AuthContext.tsx` — update 401 interceptor URL exemption to also include /auth/google

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `useSession()` from `mobile/src/context/AuthContext.tsx` — same `signIn(token)` call used after Google sign-in
- `apiClient` from `mobile/src/api/client.ts` — POST to `/auth/google` uses same client
- `AuthController` in `backend/src/auth/auth.controller.ts` — extend with new route
- `AuthService` in `backend/src/auth/auth.service.ts` — add `googleSignIn()` method; existing `register()` shows the findOrCreate pattern to follow
- `isLoading` + `ActivityIndicator` pattern from `login.tsx` / `register.tsx` — reuse for Google button disabled state

### Established Patterns
- Return shape `{ token: string }` from all auth endpoints — D-14 continues this
- Inline error via `setError('root', ...)` — D-15 follows Phase 5 D-03 convention
- `@IsString()` + `@IsNotEmpty()` DTOs — match existing RegisterDto / LoginDto patterns
- 401 interceptor URL exemption: `!url.includes('/auth/login') && !url.includes('/auth/register')` — must add `&& !url.includes('/auth/google')`

### Integration Points
- `mobile/app/(auth)/login.tsx` — insert `<View style={styles.divider}><Text>or</Text></View>` + `<GoogleSigninButton />` below the submit button
- `mobile/app/(auth)/register.tsx` — same insertion
- `backend/src/auth/dto/` — new `google-signin.dto.ts` with `@IsString() @IsNotEmpty() idToken: string`
- `backend/src/auth/auth.module.ts` — may need `HttpModule` or no change if `google-auth-library` is used directly (no HTTP client needed)
- `mobile/app.json` — add `googleServicesFile` (Android) and iOS Google client ID config
- `mobile/eas.json` — no changes expected; existing dev build profile should work

</code_context>

<specifics>
## Specific Ideas

- Screen layout (both login and register):
  ```
  [ Email          ]
  [ Password       ]
  [ Log In / Create Account ]

   ───── or ─────

  [ G  Sign in with Google ]
  ```
- The `GoogleSigninButton` component has `size` and `color` props — use `GoogleSigninButton.Size.Wide` and `GoogleSigninButton.Color.Light` for standard Google branding.
- Backend `googleSignIn()` flow: verify idToken → extract `{ email, sub, name }` → `findOne({ googleId: sub })` → if found, issue JWT. If not found: `findOne({ email })` → if found (email/password user), set `googleId = sub`, save, issue JWT (auto-link). If not found: create new user (`googleId: sub, passwordHash: null, name: name ?? email.split('@')[0]`), issue JWT.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 6-google-sign-in-full-stack*
*Context gathered: 2026-05-06*

# RideTogether — Roadmap

**Project:** RideTogether
**Current Milestone:** v1.1 Authentication and Social Login
**Created:** 2026-04-06

---

## Milestones

- ✅ **v1.0 MVP Foundation** — Phase 1 (shipped 2026-04-07) · [Archive](.planning/milestones/v1.0-ROADMAP.md)
- 📋 **v1.1 Authentication and Social Login** — Phases 2–7 (planned)

---

## Phases

<details>
<summary>✅ v1.0 MVP Foundation — Phase 1 — SHIPPED 2026-04-07</summary>

- [x] **Phase 1 — Foundation** — Monorepo, NestJS + MongoDB Atlas + Expo scaffolded, EAS configured, environments wired (5 plans, shipped 2026-04-07)

</details>

### 📋 v1.1 Authentication and Social Login (Planned)

- [x] **Phase 2 — NestJS Upgrade**: NestJS core upgraded from v7 to v10; all existing modules compile and health endpoint responds correctly
- [ ] **Phase 3 — Backend Auth (Email/Password)**: POST /auth/register and POST /auth/login return signed JWTs; JwtAuthGuard protects routes; User schema supports multi-provider from day one
- [x] **Phase 4 — Mobile Auth Foundation**: SessionProvider with SecureStore-backed token persistence; Stack.Protected navigation guard; Axios interceptors; splash screen held during token restore
- [ ] **Phase 5 — Mobile Login, Register & Logout Screens**: Login and register screens wire to backend email/password endpoints; logout clears token and returns to auth stack
- [~] **Phase 6 — Google Sign-In (Full Stack)** — DEFERRED 2026-05-11 (cut from v1.1 MVP scope; partial native config in history, code rolled back, see 06-03-SUMMARY.md)
- [~] **Phase 7 — Apple Sign-In (Full Stack)** — DEFERRED 2026-05-11 (depends on Phase 6; cut from v1.1 MVP scope)

---

## Phase Details

### Phase 2: NestJS Upgrade
**Goal**: NestJS core is on v10 with all existing modules compiling clean and the health endpoint live
**Depends on**: Phase 1
**Requirements**: UPGRADE-01
**Success Criteria** (what must be TRUE):
  1. `npm run build` in /backend completes with zero TypeScript errors after the upgrade
  2. GET /health returns `{ status: "ok", db: "connected" }` after the upgrade with no runtime errors
  3. All existing NestJS module imports resolve without peer dependency warnings
**Plans:** 2 plans
Plans:
- [x] 02-01-PLAN.md — Upgrade all dependencies to NestJS v10 ecosystem, fix ESLint config, delete dead scaffold
- [x] 02-02-PLAN.md — Replace stale e2e test with real GET /health e2e test

### Phase 3: Backend Auth (Email/Password)
**Goal**: Users can register and log in with email/password via backend endpoints; JWT guard is ready for all future protected routes
**Depends on**: Phase 2
**Requirements**: AUTH-01, AUTH-02
**Success Criteria** (what must be TRUE):
  1. POST /auth/register with a valid email and password creates a user document and returns a signed JWT
  2. POST /auth/register with a duplicate email returns a 409 conflict response
  3. POST /auth/login with correct credentials returns a signed JWT
  4. POST /auth/login with wrong credentials returns a 401 response
  5. GET /auth/me with a valid Bearer token returns the authenticated user's profile; without a token returns 401
**Plans:** 2 plans
Plans:
- [x] 03-01-PLAN.md — Install auth packages, User schema, DTOs, AuthService, JwtStrategy, AuthModule, service unit tests
- [x] 03-02-PLAN.md — AuthController, AppModule wiring, controller unit tests, e2e integration tests

### Phase 4: Mobile Auth Foundation
**Goal**: The mobile app has a complete session layer — token stored securely, navigation guard active, Axios wired with auth headers, and no login flash on startup
**Depends on**: Phase 3
**Requirements**: AUTH-05, AUTH-06, AUTH-08
**Success Criteria** (what must be TRUE):
  1. After signing in and force-quitting the app, reopening it goes directly to the authenticated screen without a login prompt
  2. On cold start with a valid stored token, the splash screen holds until token restoration completes — the login screen never flashes
  3. With no stored token, the app redirects to the login screen immediately on startup
  4. Every API request from the app automatically includes the Bearer token header without per-screen configuration
  5. A simulated 401 response from the backend triggers automatic sign-out and redirect to login
**Plans:** 3/3 plans executed
Plans:
- [x] 04-01-PLAN.md — SessionProvider, AuthContext, useSession (SecureStore + module-scope splash + Axios interceptors); cleanup of api/client.ts comments
- [x] 04-02-PLAN.md — Wire SessionProvider into _layout.tsx as outermost provider; create app/index.tsx auth-aware redirect
- [x] 04-03-PLAN.md — Manual UAT checkpoint validating all five Phase 4 success criteria on simulator/device
**UI hint**: yes

### Phase 5: Mobile Login, Register & Logout Screens
**Goal**: Users can create an account and sign in with email/password using fully validated screens; users can log out from any authenticated screen
**Depends on**: Phase 4
**Requirements**: AUTH-07
**Success Criteria** (what must be TRUE):
  1. User can submit the register screen with email and password and land on the authenticated home screen
  2. User can submit the login screen with existing credentials and land on the authenticated home screen
  3. Invalid form submissions (empty fields, malformed email, short password) show inline error messages without an alert dialog
  4. Backend error responses (wrong password, duplicate email) surface as readable inline messages on the form
  5. User can tap logout and be returned to the login screen with the session fully cleared
**Plans:** 3 plans
Plans:
**Wave 1**
- [x] 05-01-PLAN.md — Install jwt-decode, add (auth)/_layout.tsx, replace login.tsx stub with react-hook-form + zod login form

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 05-02-PLAN.md — Replace register.tsx stub with register form (409 → email field) and replace profile.tsx stub with email + Log Out

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 05-03-PLAN.md — Manual UAT checkpoint validating all 5 Phase 5 ROADMAP success criteria on simulator/device
**UI hint**: yes

### Phase 6: Google Sign-In (Full Stack) — DEFERRED 2026-05-11
**Status**: DEFERRED — cut from v1.1 MVP scope. Operator hit Google Cloud SHA-1 / DEVELOPER_ERROR friction; native plugin broke Expo Go workflow. Email/password (Phase 03) covers MVP auth.
**Resume requirements**: (1) resolve all 3 SHA-1 registrations in Android OAuth client, (2) switch dev workflow to EAS dev build, (3) re-add `@react-native-google-signin/google-signin` plugin + `expo-dev-client` + native imports rolled back in 06-03 deferral, (4) wire `handleGoogleSignIn` stubs to actual native call.
**Artifacts retained**: 06-CONTEXT.md, 06-RESEARCH not present, 06-01..04-PLAN.md, 06-GOOGLE-CLOUD-CHECKLIST.md, google-services.json, GoogleService-Info.plist, backend/.env GOOGLE_CLIENT_ID. See 06-03-SUMMARY.md.
**Goal (original)**: Users can sign in with their Google account on Android and iOS; the backend verifies the Google token and issues an app JWT
**Depends on**: Phase 5
**Requirements**: AUTH-03
**Original Success Criteria**:
  1. Tapping "Sign in with Google" on the login screen opens the native Google account picker
  2. Selecting a Google account completes sign-in and lands the user on the authenticated home screen
  3. A Google user signing in for the first time creates a new user document; subsequent sign-ins return the same user
  4. Google Sign-In works on a physical Android device built with EAS (not Expo Go)
  5. All three SHA-1 fingerprints (debug, EAS keystore, Expo Go) are registered and the build produces no DEVELOPER_ERROR code 10
**Plans**: 4 (01-02 executed, 03 partial+rolled back, 04 skipped — see SUMMARYs)
**UI hint**: yes

### Phase 7: Apple Sign-In (Full Stack) — DEFERRED 2026-05-11
**Goal**: Users on iOS can sign in with their Apple ID; the backend verifies the identity token with nonce and issues an app JWT
**Depends on**: Phase 6
**Requirements**: AUTH-04
**Success Criteria** (what must be TRUE):
  1. Tapping "Sign in with Apple" on an iOS device shows the native Apple authentication sheet
  2. Authorizing with Apple ID completes sign-in and lands the user on the authenticated home screen
  3. A returning Apple user (who already authorized the app) signs in successfully even though Apple sends no email or name on the second authorization
  4. Apple Sign-In button is not rendered on Android
  5. The backend rejects an Apple identity token submitted without a valid matching nonce
**Plans**: TBD
**UI hint**: yes

---

## Progress

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 1 — Foundation | v1.0 | 5/5 | Complete | 2026-04-07 |
| 2 — NestJS Upgrade | v1.1 | 2/2 | Complete | 2026-04-09 |
| 3 — Backend Auth (Email/Password) | v1.1 | 0/2 | Planned | - |
| 4 — Mobile Auth Foundation | v1.1 | 3/3 | Complete | 2026-05-05 |
| 5 — Mobile Login, Register & Logout Screens | v1.1 | 0/3 | Planned | - |
| 6 — Google Sign-In (Full Stack) | v1.1 | 2/4 | Deferred | 2026-05-11 |
| 7 — Apple Sign-In (Full Stack) | v1.1 | 0/0 | Deferred | 2026-05-11 |

---

*Last updated: 2026-05-11 — Phases 6 and 7 deferred; Google/Apple Sign-In cut from v1.1 MVP. Email/password auth (Phase 03) covers MVP. Expo Go workflow restored.*
*Full v1.0 phase details: `.planning/milestones/v1.0-ROADMAP.md`*

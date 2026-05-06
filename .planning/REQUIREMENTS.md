# Requirements: RideTogether v1.1 Authentication and Social Login

**Defined:** 2026-04-07
**Core Value:** A cyclist opens the app, sees rides happening nearby on a map, and joins one — in under a minute.
**Milestone:** v1.1 Authentication and Social Login

---

## v1.1 Requirements

### Infrastructure Upgrade

- [ ] **UPGRADE-01**: NestJS core upgraded from v7 to v10; all existing modules compile and GET /health responds correctly

### Authentication — Email/Password

- [ ] **AUTH-01**: User can register with email and password
- [ ] **AUTH-02**: User can log in with email and password

### Authentication — Google Sign-In

- [ ] **AUTH-03**: User can sign in with Google (Android and iOS; mobile gets Google idToken, backend verifies and issues app JWT)

### Authentication — Apple Sign-In

- [ ] **AUTH-04**: User can sign in with Apple (iOS only; nonce-verified identityToken, backend issues app JWT)

### Session Management

- [ ] **AUTH-05**: App remembers the user's session across app restarts without re-prompting for login
- [ ] **AUTH-06**: User is automatically redirected to login when session is expired or absent
- [ ] **AUTH-08**: App does not flash the login screen on startup when an authenticated session is already present

### Logout

- [ ] **AUTH-07**: User can log out (clears stored token and returns to auth stack)

---

## Future Requirements (deferred from v1.1)

- Password reset via email — email service (Sendgrid/Resend) adds scope; demo user base is controlled
- Email verification on registration — same reason; not needed for academic demo
- Biometric auth (Face ID / Touch ID) — requires refresh token rotation strategy; failure modes outweigh UX gain for MVP

---

## Out of Scope

| Feature | Reason |
|---------|--------|
| Password reset via email | Email service integration required; demo user base is controlled |
| Email verification | Same — email service required; not needed for MVP demo |
| Biometrics (Face ID / Touch ID) | Requires refresh token rotation; failure modes outweigh UX gain for 6-week MVP |
| "Remember me" checkbox | Anti-feature on mobile — persistent session is the expected default |
| Refresh token rotation | Long-lived JWT sufficient for academic demo; adds significant complexity |

---

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| UPGRADE-01 | TBD | Pending |
| AUTH-01 | TBD | Pending |
| AUTH-02 | TBD | Pending |
| AUTH-03 | TBD | Pending |
| AUTH-04 | TBD | Pending |
| AUTH-05 | TBD | Pending |
| AUTH-06 | TBD | Pending |
| AUTH-07 | TBD | Pending |
| AUTH-08 | TBD | Pending |

**Coverage:**
- v1.1 requirements: 9 total
- Mapped to phases: 0 (roadmap TBD)
- Unmapped: 9 ⚠️

---
*Requirements defined: 2026-04-07*
*Last updated: 2026-04-07 after v1.1 milestone initialization*

---
phase: 3
slug: backend-auth-email-password
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-09
---

# Phase 3 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest 29.7.0 + ts-jest 29.4.9 |
| **Config file** | `backend/package.json` (`jest` key) |
| **Quick run command** | `cd backend && npm test -- --testPathPattern=auth` |
| **Full suite command** | `cd backend && npm test` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `cd backend && npm test -- --testPathPattern=auth`
- **After every plan wave:** Run `cd backend && npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** ~15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 03-01-01 | 01 | 0 | AUTH-01 | — | N/A | unit stub | `npm test -- --testPathPattern=auth.service` | ❌ W0 | ⬜ pending |
| 03-01-02 | 01 | 0 | AUTH-02 | — | N/A | unit stub | `npm test -- --testPathPattern=auth.controller` | ❌ W0 | ⬜ pending |
| 03-01-03 | 01 | 1 | AUTH-01 | T-03-01 | Passwords stored as bcrypt hash (cost 12), never plaintext | unit | `npm test -- --testPathPattern=auth.service` | ❌ W0 | ⬜ pending |
| 03-01-04 | 01 | 1 | AUTH-01 | T-03-02 | ConflictException (409) for duplicate email | unit | `npm test -- --testPathPattern=auth.service` | ❌ W0 | ⬜ pending |
| 03-01-05 | 01 | 1 | AUTH-02 | T-03-03 | UnauthorizedException (401) for wrong password | unit | `npm test -- --testPathPattern=auth.service` | ❌ W0 | ⬜ pending |
| 03-01-06 | 01 | 1 | AUTH-02 | T-03-04 | JwtAuthGuard blocks unauthenticated requests with 401 | unit | `npm test -- --testPathPattern=auth.controller` | ❌ W0 | ⬜ pending |
| 03-01-07 | 01 | 1 | AUTH-02 | — | GET /auth/me never exposes passwordHash, googleId, appleId | unit | `npm test -- --testPathPattern=auth.controller` | ❌ W0 | ⬜ pending |
| 03-01-08 | 01 | 2 | AUTH-01 AUTH-02 | — | N/A | e2e | `cd backend && npm run test:e2e` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `backend/src/auth/auth.service.spec.ts` — unit tests for register(), login(), getProfile() covering AUTH-01 and AUTH-02
- [ ] `backend/src/auth/auth.controller.spec.ts` — unit tests for controller guard application and response shapes

*Existing infrastructure covers the test framework — no new setup needed (Jest + ts-jest already installed).*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| JWT_SECRET is present in backend/.env | AUTH-01 AUTH-02 | File is gitignored; CI/CD env check not in scope | `grep JWT_SECRET backend/.env` — must return a value |
| bcrypt native compile succeeds on Node 22 | AUTH-01 | Build-time dependency; test suite mocks bcrypt | `node -e "require('bcrypt'); console.log('ok')"` — must print ok |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending

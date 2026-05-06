---
phase: 5
slug: mobile-login-register-logout-screens
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-05-05
---

# Phase 5 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | None installed — no Jest config in mobile/package.json |
| **Config file** | none |
| **Quick run command** | `npx tsc --noEmit` (from `/mobile`) |
| **Full suite command** | `npx tsc --noEmit` (from `/mobile`) |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx tsc --noEmit` from `/mobile`
- **After every plan wave:** Visual smoke test on device/simulator
- **Before `/gsd-verify-work`:** All 5 ROADMAP success criteria manually verified on simulator/device
- **Max feedback latency:** ~10 seconds (TypeScript check)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 05-W0-01 | 01 | 0 | AUTH-11 (D-11) | — | N/A | setup | `cd mobile && npm install jwt-decode` | ❌ W0 | ⬜ pending |
| 05-01-01 | 01 | 1 | AUTH-07 | T-05-01 | secureTextEntry on password | manual | `npx tsc --noEmit` | ❌ W0 | ⬜ pending |
| 05-01-02 | 01 | 1 | AUTH-01 | — | N/A | manual | `npx tsc --noEmit` | ❌ W0 | ⬜ pending |
| 05-01-03 | 01 | 1 | AUTH-02 | — | N/A | manual | `npx tsc --noEmit` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `cd mobile && npm install jwt-decode` — install jwt-decode@4.0.0 (required by D-11 for profile screen)

*Existing infrastructure covers TypeScript compile check; no test framework installation needed.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Register screen submits and lands on home | AUTH-01 | No mobile test framework | Open app → tap Register link → fill email + password → tap Register button → verify home screen loads |
| Login screen submits and lands on home | AUTH-02 | No mobile test framework | Open app → fill valid credentials → tap Log In → verify home screen loads |
| Inline errors on empty/invalid submit | AUTH-07 | No mobile test framework | Tap submit with empty fields → verify red error text appears below each invalid field (no dialog) |
| Backend error surfaces inline | AUTH-07 | No mobile test framework | Submit wrong password → verify "Incorrect email or password" appears inline (no alert dialog) |
| Logout clears session and returns to login | AUTH-07 | No mobile test framework | Tap Log Out on profile screen → verify app navigates to login screen and token is cleared |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references (jwt-decode install)
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending

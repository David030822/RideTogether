---
phase: 4
slug: mobile-auth-foundation
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-05-04
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | None (mobile has no Jest setup) — TypeScript compile check only |
| **Config file** | none — mobile/package.json has no test script |
| **Quick run command** | `cd mobile && npx tsc --noEmit` |
| **Full suite command** | `cd mobile && npx tsc --noEmit` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `cd mobile && npx tsc --noEmit`
- **After every plan wave:** Run `cd mobile && npx tsc --noEmit` + manual simulator test
- **Before `/gsd-verify-work`:** TypeScript must be zero errors + all 5 success criteria tested manually on simulator
- **Max feedback latency:** ~10 seconds (compile only)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 04-01-01 | 01 | 1 | AUTH-05 | — | Token stored in OS keystore (SecureStore), not AsyncStorage | compile | `cd mobile && npx tsc --noEmit` | ❌ W0 | ⬜ pending |
| 04-01-02 | 01 | 1 | AUTH-08 | — | Splash screen holds during async token restore | compile | `cd mobile && npx tsc --noEmit` | ❌ W0 | ⬜ pending |
| 04-01-03 | 01 | 1 | AUTH-06 | — | Navigation guard reads isRestoring, returns null during restore | compile | `cd mobile && npx tsc --noEmit` | ❌ W0 | ⬜ pending |
| 04-01-04 | 01 | 1 | AUTH-05 | T-04-01 | Bearer token injected on every request; no token = no header | compile | `cd mobile && npx tsc --noEmit` | ❌ W0 | ⬜ pending |
| 04-01-05 | 01 | 1 | AUTH-06 | T-04-02 | 401 response triggers signOut + redirect (no infinite loop) | manual | Simulator: trigger 401, observe redirect | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

None — mobile project has no test framework. Validation relies on TypeScript compile checks + manual simulator testing against the 5 ROADMAP success criteria.

*Existing infrastructure covers the compile-time verification layer.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Force-quit + reopen goes to authenticated screen | AUTH-05 | Requires physical app restart on simulator | Sign in → force-quit → reopen → confirm no login flash |
| Splash screen holds during token restore | AUTH-08 | UI timing behavior, no automated assertion | Cold start with stored token → observe splash holds → tabs appear |
| No stored token redirects to login | AUTH-06 | Requires SecureStore clear + restart | Delete app → reinstall → confirm login screen shows immediately |
| Bearer token header on every API request | AUTH-05 | Requires network inspector or proxy | Sign in → make API request → confirm Authorization: Bearer present in headers |
| 401 triggers signOut + redirect | AUTH-06 | Requires backend returning 401 | With valid token → backend returns 401 → confirm redirect to login |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending

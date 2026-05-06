---
phase: 2
slug: nestjs-upgrade
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-08
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest 29.7.0 (target after upgrade) |
| **Config file** | `backend/package.json` (jest section) + `backend/test/jest-e2e.json` |
| **Quick run command** | `cd backend && npm run build` |
| **Full suite command** | `cd backend && npm run build && npm test && npm run test:e2e` |
| **Estimated runtime** | ~30 seconds (build + unit tests) |

---

## Sampling Rate

- **After every task commit:** Run `cd backend && npm run build`
- **After every plan wave:** Run `cd backend && npm run build && npm test`
- **Before `/gsd-verify-work`:** Full suite must be green (`npm run build && npm test && npm run lint`)
- **Max feedback latency:** ~30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 02-01-01 | 01 | 1 | UPGRADE-01 | — | N/A | build check | `cd backend && npm run build` | N/A | ⬜ pending |
| 02-01-02 | 01 | 1 | UPGRADE-01 | — | N/A | install check | `cd backend && npm install 2>&1 \| grep -c "peer dep"` | N/A | ⬜ pending |
| 02-01-03 | 01 | 1 | UPGRADE-01 | — | N/A | lint check | `cd backend && npm run lint` | ✅ | ⬜ pending |
| 02-02-01 | 02 | 2 | UPGRADE-01 | — | N/A | e2e | `cd backend && npm run test:e2e` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `backend/test/app.e2e-spec.ts` — replace stale `GET /` scaffold with real `GET /health` e2e test (covers UPGRADE-01 criterion #2)

*Note: e2e test requires a live MongoDB Atlas connection (MONGODB_URI env var). This is the same requirement as `npm run start:dev`. Automated CI mocking is out of scope for Phase 2.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| GET /health returns `{ status: "ok", db: "connected" }` | UPGRADE-01 | Requires live Atlas connection for `db: "connected"` state | Start server with `npm run start:dev`, curl `localhost:3000/health`, verify JSON response |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending

---
phase: "01-foundation"
date: "2026-04-07"
asvs_level: 1
threats_total: 20
threats_closed: 20
threats_open: 0
auditor: gsd-security-auditor
---

# Security Audit — Phase 01: Foundation

## Threat Register

| Threat ID | Category | Disposition | Status | Evidence |
|-----------|----------|-------------|--------|----------|
| T-1.1.1 | Secret Exposure — .env committed | mitigate | CLOSED | `backend/.gitignore` line 3: `.env`; `mobile/.gitignore` line 35: `.env` |
| T-1.1.2 | Secret Exposure — API key hardcoded | mitigate | CLOSED | `mobile/app.json` line 42: `"PLACEHOLDER_REPLACE_BEFORE_BUILD"` |
| T-1.1.3 | Build Identity — package name change | accept | CLOSED | See Accepted Risks |
| T-1.1.4 | Repo Hygiene — node_modules committed | mitigate | CLOSED | `backend/.gitignore` line 1: `node_modules/`; `mobile/.gitignore` line 4: `node_modules/` |
| T-1.2.1 | Secret Exposure — URI in logs | mitigate | CLOSED | `backend/src/main.ts` lines 22-27: only `'MongoDB Atlas connected successfully'` and `err.message` logged; URI never referenced in any log call |
| T-1.2.2 | Network — Atlas IP allowlist | accept | CLOSED | See Accepted Risks |
| T-1.2.3 | Information Disclosure — health endpoint | accept | CLOSED | See Accepted Risks |
| T-1.2.4 | Config — isGlobal false breaks DI | mitigate | CLOSED | `backend/src/app.module.ts` line 11: `isGlobal: true` |
| T-1.3.1 | Data Integrity — coordinate order | mitigate | CLOSED | `backend/src/rides/schemas/ride.schema.ts` line 14: `// [longitude, latitude] — longitude FIRST (GeoJSON spec)`; line 8: `// CRITICAL: coordinates are [longitude, latitude]` |
| T-1.3.2 | Availability — missing 2dsphere index | mitigate | CLOSED | `backend/src/rides/schemas/ride.schema.ts` line 46: `RideSchema.index({ location: '2dsphere' })` placed after `SchemaFactory.createForClass` |
| T-1.3.3 | Data Integrity — creatorId as string | mitigate | CLOSED | `backend/src/rides/schemas/ride.schema.ts` line 33: `@Prop({ type: Types.ObjectId, ref: 'User', required: true })` |
| T-1.3.4 | Config — autoIndex disabled | mitigate | CLOSED | `backend/src/app.module.ts` `MongooseModule.forRootAsync` config contains no `autoIndex: false`; default is true |
| T-1.4.1 | Build Config — eas.json not committed | mitigate | CLOSED | `mobile/.gitignore` contains no `eas.json` entry; `mobile/eas.json` exists and is committed |
| T-1.4.2 | Secret Exposure — Maps key in app.json | mitigate | CLOSED | `mobile/app.json` line 42: `"PLACEHOLDER_REPLACE_BEFORE_BUILD"` (EAS angle; same file as T-1.1.2) |
| T-1.4.3 | Build Identity — package name change | mitigate | CLOSED | `mobile/app.json` line 12: `"package": "com.ridetogether.app"`; `mobile/EAS_SETUP.md` documents immutability requirement |
| T-1.4.4 | Build Config — EAS projectId missing | accept | CLOSED | See Accepted Risks |
| T-1.5.1 | Secret Exposure — .env committed | mitigate | CLOSED | `backend/.gitignore`, `mobile/.gitignore`, `.gitignore` (root `**/.env`) all exclude `.env`; `.env.example` files contain no real values |
| T-1.5.2 | Auth Config — JWT_SECRET empty | mitigate | CLOSED | `backend/.env.example` lines 19-20: generation command documented (`openssl rand -base64 64`); `JWT_SECRET=` is intentionally empty placeholder requiring manual population |
| T-1.5.3 | Config — EXPO_PUBLIC_ prefix omitted | mitigate | CLOSED | `mobile/src/api/client.ts` line 4: `process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000'`; all `mobile/.env.example` vars use `EXPO_PUBLIC_` prefix |
| T-1.5.4 | Secret Exposure — google-services.json | mitigate | CLOSED | `mobile/.gitignore` line 38: `google-services.json`; root `.gitignore` line 38: `google-services.json` |

## Accepted Risks

Acceptance rationale is documented in the originating PLAN.md for each threat. The plan itself serves as the acceptance record for this academic/MVP project.

| Threat ID | Risk Statement | Acceptance Rationale | Owner |
|-----------|---------------|----------------------|-------|
| T-1.1.3 | Android package name `com.ridetogether.app` cannot be changed after first EAS build; locking it creates a permanent app identity constraint | Package set to final value (`com.ridetogether.app`) before any build is run; documented in CLAUDE.md as a constraint. Low operational risk since this is a portfolio project with no App Store submission planned for MVP. | Developer |
| T-1.2.2 | Atlas IP allowlist set to `0.0.0.0/0` during development allows any IP to attempt connection | Accepted for development phase; `.env.example` comment instructs restricting to Railway IP before submission (Phase 7). Atlas authentication (username/password in URI) remains as primary access control layer. | Developer |
| T-1.2.3 | `GET /health` is unauthenticated and returns `db: 'connected'/'disconnected'` state | MVP/academic scope. Response exposes only a binary connectivity state string — no credentials, no topology, no hostnames, no internal structure. Endpoint doubles as Railway deployment health check (Phase 7) and must remain unauthenticated for that purpose. | Developer |
| T-1.4.4 | EAS `projectId` is absent from `app.json` until developer runs `eas init`; cloud builds will fail until this step is completed | `mobile/EAS_SETUP.md` documents the `eas login` + `eas init` steps explicitly. `eas.json` itself is valid and committed. The missing `projectId` is a developer onboarding step, not a security gap — it does not expose any secret. | Developer |

## Unregistered Flags

None. All five SUMMARY.md files (`01-01` through `01-05`) report no new attack surface beyond what was planned in the threat registers. No threat flags require logging.

## Audit Trail

| Date | Auditor | Action | Result |
|------|---------|--------|--------|
| 2026-04-07 | gsd-security-auditor (claude-sonnet-4-6) | Initial audit — Phase 01-foundation, all 5 plans (01-01 through 01-05) | 20/20 threats CLOSED, 0 open |

### Files Audited

- `backend/src/main.ts`
- `backend/src/app.module.ts`
- `backend/src/health/health.controller.ts`
- `backend/src/rides/schemas/ride.schema.ts`
- `backend/src/rides/rides.module.ts`
- `backend/.env.example`
- `backend/.gitignore`
- `mobile/.env.example`
- `mobile/.gitignore`
- `mobile/app.json`
- `mobile/eas.json`
- `mobile/src/api/client.ts`
- `mobile/src/types/index.ts`
- `.gitignore` (root)

### Planning Artifacts Reviewed

- `.planning/phases/01-foundation/01-01-PLAN.md` through `01-05-PLAN.md`
- `.planning/phases/01-foundation/01-01-SUMMARY.md` through `01-05-SUMMARY.md`

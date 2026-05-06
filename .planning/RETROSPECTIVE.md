# Project Retrospective

*A living document updated after each milestone. Lessons feed forward into future planning.*

## Milestone: v1.0 — MVP Foundation

**Shipped:** 2026-04-07
**Phases:** 1 | **Plans:** 5 | **Tasks:** 8 | **LOC:** ~26,700 TypeScript/TSX

### What Was Built

- NestJS 10 backend scaffold with strict TypeScript, ValidationPipe, CORS, all Phase 1 deps
- MongoDB Atlas connection via MongooseModule.forRootAsync + ConfigService; GET /health endpoint
- Ride schema with GeoJSON Point sub-class and 2dsphere index for geospatial queries
- EAS build configured with development/preview/production profiles for Android
- Axios API client stub and shared TypeScript type interfaces (User, GeoPoint, Ride, ApiResponse<T>)
- Full environment config pattern — .env.example files documenting all 7-phase keys

### What Worked

- Atomic commits per task made git history clean and easy to verify
- Strict TypeScript from day one caught the MongooseModule property initialization issue early
- Definite assignment assertions (!) pattern for Mongoose schemas — found and fixed before it caused problems downstream
- Keeping the mobile API client and type interfaces as stubs with explicit Phase 2 comments — clean handoff surface
- Nyquist validation caught 3 gaps and resolved all 3 with real unit tests (not mocks that hide issues)
- Parallel planning research before execution produced well-informed decisions (no re-work)

### What Was Inefficient

- AppController scaffolding left unregistered — NestJS CLI output should be cleaned immediately after init
- E2E test scaffold (app.e2e-spec.ts) not updated to match actual implementation — should be purged or replaced during Plan 1.1
- `roadmap analyze` tool couldn't parse the ROADMAP.md format during audit — minor CLI compatibility issue
- SUMMARY.md one-liner extraction failed for 4 of 5 plans (frontmatter format issue) — worth fixing before v1.1

### Patterns Established

- **Environment-first:** All env vars documented in .env.example before any code references them
- **Stub with comment:** Deferred implementations use placeholder text naming the phase that completes them
- **Schema index post-factory:** `RideSchema.index({ location: '2dsphere' })` must appear after `SchemaFactory.createForClass(Ride)` — not on the `@Prop` decorator
- **MongooseModule.forRootAsync:** Always use forRootAsync (not forRoot) to allow ConfigService injection
- **maxPoolSize: 5:** Atlas M0 safety — 5 connections per instance, never use default unlimited

### Key Lessons

1. Strict TypeScript + NestJS Mongoose schemas need definite assignment assertions (`!`) on all `@Prop` properties — `strictPropertyInitialization` will fail without them
2. Human verification items (live Atlas connection, EAS build) should be documented in `.env.example` and `EAS_SETUP.md` at creation time, not as an afterthought
3. The mobile app needs a root `app/index.tsx` from day one — Expo Router has no defined launch route without it; include this in Phase 1 plans going forward

### Cost Observations

- Model: Claude Sonnet 4.6 throughout
- Notable: Parallel plan execution (waves) significantly reduced wall-clock time for foundation phase

---

## Cross-Milestone Trends

### Process Evolution

| Milestone | Phases | Plans | Key Change |
|-----------|--------|-------|------------|
| v1.0 | 1 | 5 | Initial setup — GSD workflow established |

### Cumulative Quality

| Milestone | Unit Tests | Coverage | Nyquist |
|-----------|------------|----------|---------|
| v1.0 | 16 | health + schema + module wiring | Compliant (3/3 gaps resolved) |

### Top Lessons (Verified Across Milestones)

1. Strict TypeScript requires explicit patterns for runtime-populated objects (Mongoose schemas, DI-injected services)
2. Stub files need clear phase annotations to avoid confusion about what's intentional vs. missing

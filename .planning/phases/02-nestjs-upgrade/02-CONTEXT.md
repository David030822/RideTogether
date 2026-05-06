---
phase: 2
name: NestJS Upgrade
status: context-captured
created: 2026-04-08
---

# Phase 2 Context: NestJS Upgrade

## Phase Goal
NestJS core upgraded from v7 to v10; all existing modules compile clean and the health endpoint responds correctly.

## Requirement
- UPGRADE-01

## Success Criteria (from ROADMAP.md)
1. `npm run build` in /backend completes with zero TypeScript errors after the upgrade
2. GET /health returns `{ status: "ok", db: "connected" }` after the upgrade with no runtime errors
3. All existing NestJS module imports resolve without peer dependency warnings

---

## Canonical Refs

- `.planning/ROADMAP.md` — Phase 2 goal, success criteria, requirement UPGRADE-01
- `.planning/REQUIREMENTS.md` — UPGRADE-01 definition
- `.planning/STATE.md` — open tech debt items from Phase 1
- `backend/package.json` — current dependency versions (starting point for upgrade)
- `backend/.eslintrc.js` — ESLint config to modernize
- `backend/src/app.module.ts` — root module; app.controller.ts NOT registered here
- `backend/src/main.ts` — app bootstrap
- `backend/src/app.controller.ts` — unregistered controller (tech debt)
- `backend/test/app.e2e-spec.ts` — stale scaffold test (tech debt)

---

## Decisions

### Upgrade breadth — Full sweep
**Decision:** Update everything in one coordinated upgrade pass — not just NestJS v10 core packages.

Packages to update:
- `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express` → v10.x
- `@nestjs/cli`, `@nestjs/schematics`, `@nestjs/testing` → v10.x
- `reflect-metadata` → `^0.2.0` (NestJS v10 requires 0.2.x, not 0.1.x)
- `rimraf` → v4 or v5 (v3 is EOL)
- `typescript` → v5.x (see below)
- `@types/node` → v18.x or v20.x (current Node LTS)
- `jest` + `ts-jest` + `@types/jest` → v29.x (Jest 26 is EOL; ts-jest must match Jest major)
- `supertest` + `@types/supertest` → current
- `eslint` + `@typescript-eslint/*` → current v7/v8 ESLint compatible versions (see ESLint decision)
- `eslint-config-prettier`, `eslint-plugin-prettier` → current
- `prettier` → current

**Why full sweep:** `@nestjs/mongoose` and `@nestjs/config` were already updated to their latest major versions in Phase 1. A partial NestJS-core-only upgrade would leave Jest 26 (EOL), TypeScript 4 (legacy), and a broken ESLint config as future debt. Since the backend is already open for surgery and success criteria requires zero peer dependency warnings, a clean sweep now is lower risk than accumulating follow-up upgrade tickets.

**Claude's discretion:** Researcher/planner to determine exact version pins. Pin aggressively (not just `^`) for the major version boundary to avoid surprises.

### TypeScript version — 5.x
**Decision:** Upgrade to TypeScript 5.x (latest stable in the 5.x line).

**Why not TS 4.8 minimum:** NestJS v10 recommends TS 5.x. The `@nestjs/mongoose` v11 and `@nestjs/config` v4 already in the codebase were built against TS 5.x expectations. Staying on TS 4.x would also create friction when adding Passport.js, JWT decorators, and other packages in Phase 3+.

**Implication for tsconfig.json:**
- `experimentalDecorators` stays `true` (NestJS still uses legacy decorator syntax)
- `emitDecoratorMetadata` stays `true`
- `target` and `lib` should be updated to match the new Node types baseline

### Tech debt cleanup — Clean both in Phase 2
**Decision:** Address both open items from Phase 1 STATE.md as part of Phase 2.

1. **`backend/src/app.controller.ts`** — This file is not imported in AppModule and serves no purpose. **Delete it.** It's a scaffold artifact with no functionality. If it had a use, it would have been registered in Phase 1.

2. **`backend/test/app.e2e-spec.ts`** — The stale scaffold test calls `GET /` which doesn't exist (AppController is unregistered). **Replace it** with a real `GET /health` e2e test that verifies the health endpoint returns `{ status: "ok" }`. This also satisfies success criterion #2 with an automated verification.

**Why Phase 2 not Phase 3:** The backend is already open for a coordinated upgrade. Deleting a dead file and writing one real e2e test adds minimal scope while eliminating noise from the repo. Phase 3 (auth) should start from a clean baseline.

---

## Deferred Ideas

None raised during discussion.

---

## Constraints
- Free/low-cost infrastructure only (CLAUDE.md)
- No scope creep — this phase delivers a compiling backend only; no new endpoints or functionality
- `@nestjs/mongoose` v11 and `@nestjs/config` v4 are already installed — these are the starting point, not targets

---

## Codebase Starting State (Phase 2 baseline)

| Package | Current | Target |
|---------|---------|--------|
| @nestjs/common | ^7.5.1 | ^10.x |
| @nestjs/core | ^7.5.1 | ^10.x |
| @nestjs/platform-express | ^7.5.1 | ^10.x |
| @nestjs/mongoose | ^11.0.4 | already current |
| @nestjs/config | ^4.0.3 | already current |
| @nestjs/cli (dev) | ^7.5.1 | ^10.x |
| @nestjs/schematics (dev) | ^7.1.3 | ^10.x |
| @nestjs/testing (dev) | ^7.5.1 | ^10.x |
| typescript | ^4.0.5 | ^5.x |
| reflect-metadata | ^0.1.13 | ^0.2.0 |
| rxjs | ^7.8.2 | already current |
| jest | ^26.6.3 | ^29.x |
| ts-jest | ^26.4.3 | ^29.x |
| @types/jest | ^26.0.15 | ^29.x |
| @types/node | ^14.18.63 | ^18.x or ^20.x |

**ESLint starting state:**
- `.eslintrc.js` extends `prettier/@typescript-eslint` — deprecated since eslint-config-prettier v8; must be replaced with `prettier` (flat)
- ESLint v7 — update to v8 (or v9 flat config if NestJS CLI scaffold has moved there)

**Modules in scope:**
- `AppModule` — root, wires ConfigModule + MongooseModule + HealthModule + RidesModule
- `HealthModule` — GET /health, checks MongoDB connection state
- `RidesModule` — rides module with schemas (no controller yet, just structure)
- `main.ts` — NestFactory.create, ValidationPipe, CORS, port listen

No user-facing behavior changes. This is purely a compilation and dependency upgrade.

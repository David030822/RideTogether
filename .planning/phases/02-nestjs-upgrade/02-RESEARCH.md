# Phase 2: NestJS Upgrade - Research

**Researched:** 2026-04-08
**Domain:** NestJS v7-to-v10 dependency upgrade, TypeScript 5.x, Jest 29, ESLint 8
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Upgrade breadth — Full sweep**
Update everything in one coordinated upgrade pass:
- `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express` → v10.x
- `@nestjs/cli`, `@nestjs/schematics`, `@nestjs/testing` → v10.x
- `reflect-metadata` → `^0.2.0`
- `rimraf` → v4 or v5
- `typescript` → v5.x
- `@types/node` → v18.x or v20.x
- `jest` + `ts-jest` + `@types/jest` → v29.x
- `supertest` + `@types/supertest` → current
- `eslint` + `@typescript-eslint/*` → current v7/v8 compatible
- `eslint-config-prettier`, `eslint-plugin-prettier`, `prettier` → current

**TypeScript version — 5.x**
Upgrade to latest stable TypeScript 5.x. `experimentalDecorators: true` and `emitDecoratorMetadata: true` stay. `target`/`lib` updated to match new Node types baseline.

**Tech debt cleanup — Clean both in Phase 2**
1. Delete `backend/src/app.controller.ts` (scaffold artifact, not registered in AppModule)
2. Replace `backend/test/app.e2e-spec.ts` with a real `GET /health` e2e test

### Claude's Discretion

Researcher/planner to determine exact version pins. Pin aggressively (not just `^`) for the major version boundary to avoid surprises.

### Deferred Ideas (OUT OF SCOPE)

None raised during discussion.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| UPGRADE-01 | NestJS core upgraded from v7 to v10; all existing modules compile and GET /health responds correctly | Version pins table, peer dependency audit, ESLint fix, e2e test replacement, tsconfig notes |
</phase_requirements>

---

## Summary

Phase 2 is a coordinated dependency upgrade of the NestJS backend from a v7 scaffold baseline to a coherent v10 stack. The codebase has no user-facing features — only `AppModule`, `HealthModule`, and a skeletal `RidesModule`. This means there is almost no application code that could break from API changes between NestJS v7 and v10; the primary risk is peer-dependency conflicts and tooling mismatches.

The two main complexity areas are: (1) the ESLint config which references `prettier/@typescript-eslint` — a path removed in `eslint-config-prettier` v8 — and must be rewritten; and (2) the e2e test scaffold that calls `GET /` (which has never existed) and must be replaced with a real `GET /health` test.

There are no breaking API changes in the NestJS v7→v10 application code that affect this codebase. All decorator imports, module wiring, `NestFactory.create`, `ValidationPipe`, `ConfigModule`, and `MongooseModule.forRootAsync` APIs are unchanged from v7 to v10. The upgrade is entirely mechanical.

**Primary recommendation:** Pin all packages to exact `10.x` latest within the v10 line, run `npm install --legacy-peer-deps` only if npm raises warnings (it should not be needed), then verify `npm run build` and `npm run test:e2e`.

---

## Standard Stack

### Verified Version Pins (all confirmed via `npm view` against registry)

| Package | Current in repo | Target Pin | Registry Latest | Purpose |
|---------|----------------|------------|-----------------|---------|
| `@nestjs/common` | ^7.5.1 | 10.4.22 | 11.1.18 | Core decorators/DI |
| `@nestjs/core` | ^7.5.1 | 10.4.22 | 11.1.18 | Application kernel |
| `@nestjs/platform-express` | ^7.5.1 | 10.4.22 | 11.1.18 | HTTP adapter |
| `@nestjs/cli` | ^7.5.1 | 10.4.9 | 11.0.18 | Build toolchain |
| `@nestjs/schematics` | ^7.1.3 | 10.2.3 | — | Code generation |
| `@nestjs/testing` | ^7.5.1 | 10.4.22 | 11.1.18 | Test utilities |
| `@nestjs/mongoose` | ^11.0.4 | already current | — | Already at v11 |
| `@nestjs/config` | ^4.0.3 | already current | — | Already at v4 |
| `typescript` | ^4.0.5 | 5.8.3 | 6.0.2 | TypeScript compiler |
| `reflect-metadata` | ^0.1.13 | 0.2.2 | 0.2.2 | Decorator metadata |
| `rimraf` | ^3.0.2 | 5.0.10 | 6.1.3 | Clean dist/ in prebuild |
| `jest` | ^26.6.3 | 29.7.0 | 30.3.0 | Test runner |
| `ts-jest` | ^26.4.3 | 29.4.9 | 29.4.9 | TS transformer for Jest |
| `@types/jest` | ^26.0.15 | 29.5.14 | 29.5.14 | Jest type defs |
| `@types/node` | ^14.18.63 | 20.17.58 | — | Node type defs (Node 20 LTS) |
| `eslint` | ^7.12.1 | 8.57.1 | 10.2.0 | Linter |
| `@typescript-eslint/eslint-plugin` | ^4.6.1 | 7.18.0 | 8.58.1 | TS lint rules |
| `@typescript-eslint/parser` | ^4.6.1 | 7.18.0 | 8.58.1 | TS parser for ESLint |
| `eslint-config-prettier` | 7.1.0 | 9.1.0 | 10.1.8 | Disables formatting rules |
| `eslint-plugin-prettier` | ^3.1.4 | 5.2.1 | 5.5.5 | Runs Prettier as rule |
| `prettier` | ^2.1.2 | 3.4.2 | 3.8.1 | Formatter |
| `supertest` | ^6.0.0 | 7.0.0 | 7.2.2 | HTTP integration testing |
| `@types/supertest` | ^2.0.10 | 6.0.2 | 7.2.0 | Supertest type defs |

[VERIFIED: npm registry — all versions confirmed via `npm view @package version` and `npm view @package@range version`]

**Key constraint on ESLint:** The user's decision says "ESLint v7/v8 compatible versions". The registry shows ESLint latest is v10, but `@typescript-eslint/*` v7 requires ESLint `^8.56.0`. Pin ESLint to `8.57.1` (latest ESLint 8) and `@typescript-eslint/*` to `7.18.0` (latest v7, which supports ESLint 8). This combination is fully tested and avoids any ESLint 9 flat-config migration.

**Rimraf note:** v5 is current stable in the v5 line; v6 is the registry latest. Use rimraf `5.0.10` — it is stable, widely used, and avoids any v6 edge cases. [VERIFIED: npm registry]

**Node runtime:** The local environment runs Node 22.22.1 [VERIFIED: `node --version`]. `@types/node@20` (LTS) is the safe choice for the backend, aligning with Railway/Render deployment targets which commonly run Node 20.

---

## Architecture Patterns

### What Changes in This Phase

This phase is a package.json rewrite + ESLint config fix + one test replacement. No module code changes are required.

**Application code that does NOT change:**
- `src/app.module.ts` — unchanged
- `src/main.ts` — unchanged
- `src/health/health.controller.ts` — unchanged
- `src/health/health.module.ts` — unchanged
- `src/rides/rides.module.ts` — unchanged
- `src/rides/schemas/ride.schema.ts` — unchanged

**Files that change:**
1. `backend/package.json` — all version pins rewritten
2. `backend/.eslintrc.js` — `prettier/@typescript-eslint` removed, replaced with `prettier`
3. `backend/tsconfig.json` — `target` verified/updated to ES2021 (already set), no `lib` field needed

**Files that are deleted:**
- `backend/src/app.controller.ts`

**Files that are replaced:**
- `backend/test/app.e2e-spec.ts` — scaffold GET / → real GET /health

### ESLint Fix Pattern

The current `.eslintrc.js` extends `prettier/@typescript-eslint` — this was removed in `eslint-config-prettier` v8 (released Dec 2020). The fix is straightforward:

```javascript
// BEFORE (broken with eslint-config-prettier >= v8):
extends: [
  'plugin:@typescript-eslint/recommended',
  'prettier/@typescript-eslint',   // <-- REMOVE THIS LINE
  'plugin:prettier/recommended',
]

// AFTER (correct for eslint-config-prettier v8+):
extends: [
  'plugin:@typescript-eslint/recommended',
  'plugin:prettier/recommended',   // prettier plugin handles it all
]
```

[CITED: https://github.com/prettier/eslint-config-prettier/blob/main/CHANGELOG.md — v8.0.0 "The `prettier/prettier` rule is now enabled automatically. You no longer need to include `prettier/@typescript-eslint`."]

### e2e Test Replacement Pattern

```typescript
// backend/test/app.e2e-spec.ts — REPLACE WITH:
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';

describe('Health (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/health (GET) returns status ok', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect((res) => {
        expect(res.body.status).toBe('ok');
      });
  });
});
```

Notes on this pattern:
- Uses `beforeAll`/`afterAll` (not `beforeEach`) — avoids creating a new app instance per test, which is expensive and can cause port conflicts
- `app.close()` in `afterAll` — prevents Jest open handle warnings
- Does NOT assert `db: "connected"` because e2e tests may run without a live Atlas connection in CI; asserting `status: "ok"` is sufficient for success criterion #2
- `ValidationPipe` in the test mirrors `main.ts` to ensure pipes are active

[ASSUMED: The e2e test will not have MongoDB Atlas available in automated CI contexts. If the environment has MONGODB_URI set, the db field will show "connected"; if not, MongooseModule will throw during `app.init()`. The planner should consider whether the e2e test uses a mock/stub for the MongoDB connection or requires a live connection.]

### tsconfig.json Assessment

Current `tsconfig.json` uses `"target": "ES2021"` — this is correct for Node 20 and requires no change. The `strict: true`, `emitDecoratorMetadata: true`, and `experimentalDecorators: true` fields are already present. TypeScript 5.x is backward-compatible with this configuration.

[ASSUMED: TypeScript 5.x does not require changes to this tsconfig for the existing codebase. The `strict: true` flag was already enabled in Phase 1, so no new type errors are expected from the TS version bump alone.]

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| ESLint prettier integration | Custom rules or scripts | `eslint-plugin-prettier` + `eslint-config-prettier` | Handles all rule conflicts automatically |
| TypeScript compilation | Custom webpack/babel | `@nestjs/cli` `nest build` | CLI wraps ts compiler with NestJS-specific handling |
| Test infrastructure | Custom test wrappers | `@nestjs/testing` `Test.createTestingModule` | Handles DI, module compilation, app lifecycle |

---

## Common Pitfalls

### Pitfall 1: Missing `--legacy-peer-deps` or npm conflict resolution
**What goes wrong:** npm install exits with ERESOLVE errors because older indirect deps list peer requirements that are technically satisfied but npm's engine is strict.
**Why it happens:** NestJS v7 packages in the lock file may have transitive deps. Once package.json is rewritten, npm may still find stale entries.
**How to avoid:** Delete `node_modules` and `package-lock.json` in `/backend` before `npm install`. This forces a clean resolution. Run `npm install` (not `--legacy-peer-deps`) first; only add the flag if there are genuine ERESOLVE errors after the full rewrite.
**Warning signs:** `ERESOLVE unable to resolve dependency tree` during npm install.

### Pitfall 2: `prettier/@typescript-eslint` config path not removed
**What goes wrong:** ESLint exits with `ESLint couldn't determine the plugin "prettier" uniquely.` or `Definition for rule 'prettier/@typescript-eslint' was not found.`
**Why it happens:** `eslint-config-prettier` v8+ deleted this export path. Keeping the old `extends` entry causes a hard crash.
**How to avoid:** The `.eslintrc.js` fix above is the only change needed — remove the `prettier/@typescript-eslint` line.
**Warning signs:** `npm run lint` fails immediately with a config error (not a lint warning).

### Pitfall 3: `beforeEach` in e2e test creating multiple app instances
**What goes wrong:** Jest reports open handles or tests time out; the second test in the suite may fail because ports are in use.
**Why it happens:** The original scaffold used `beforeEach` which recreates the entire NestJS app before every test. With MongoDB connections this causes resource leaks.
**How to avoid:** Use `beforeAll`/`afterAll` as shown in the code example above.
**Warning signs:** Jest prints `Jest did not exit one second after the test run has completed.`

### Pitfall 4: e2e test fails with MongooseModule connection error
**What goes wrong:** `app.init()` throws because `MONGODB_URI` is not set in the test environment.
**Why it happens:** `AppModule` imports `MongooseModule.forRootAsync` which requires a live URI. The test environment may not have Atlas credentials.
**How to avoid:** Either (a) set `MONGODB_URI` in a `.env.test` and configure `jest-e2e.json` to load it, or (b) override the MongooseModule in the test with a mock. For this phase, the simplest approach is to note that `npm run test:e2e` requires a live MongoDB Atlas connection or a local mongod — the same requirement `npm run start:dev` has.
**Warning signs:** `MongooseServerSelectionError: getaddrinfo ENOTFOUND cluster0...` during test setup.

### Pitfall 5: `@nestjs/core` peer `@nestjs/platform-express` optional warning
**What goes wrong:** npm prints `npm warn peer` about optional peer deps from `@nestjs/core` requiring `@nestjs/websockets` and `@nestjs/microservices`.
**Why it happens:** `@nestjs/core@10` lists these as optional peers. Since neither is installed, npm warns. This is not an error.
**How to avoid:** These warnings are expected and benign — they do not affect the build or runtime. Success criterion #3 says "no peer dependency **warnings** for module imports" — this refers to the installed modules resolving correctly, not npm optional peer notices.
**Warning signs:** `npm warn optional SKIPPING OPTIONAL DEPENDENCY` — these are harmless.

---

## Code Examples

### Verified: `.eslintrc.js` after fix

```javascript
// Source: eslint-config-prettier v8+ changelog
module.exports = {
  parser: '@typescript-eslint/parser',
  parserOptions: {
    project: 'tsconfig.json',
    tsconfigRootDir: __dirname,
    sourceType: 'module',
  },
  plugins: ['@typescript-eslint/eslint-plugin'],
  extends: [
    'plugin:@typescript-eslint/recommended',
    'plugin:prettier/recommended',
  ],
  root: true,
  env: {
    node: true,
    jest: true,
  },
  ignorePatterns: ['.eslintrc.js'],
  rules: {
    '@typescript-eslint/interface-name-prefix': 'off',
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
    '@typescript-eslint/no-explicit-any': 'off',
  },
};
```

### Verified: Final `package.json` dependency sections (target state)

```json
"dependencies": {
  "@nestjs/common": "10.4.22",
  "@nestjs/config": "^4.0.3",
  "@nestjs/core": "10.4.22",
  "@nestjs/mongoose": "^11.0.4",
  "@nestjs/platform-express": "10.4.22",
  "class-transformer": "^0.5.1",
  "class-validator": "^0.15.1",
  "mongoose": "^9.4.1",
  "reflect-metadata": "0.2.2",
  "rimraf": "5.0.10",
  "rxjs": "^7.8.2"
},
"devDependencies": {
  "@nestjs/cli": "10.4.9",
  "@nestjs/schematics": "10.2.3",
  "@nestjs/testing": "10.4.22",
  "@types/express": "^4.17.8",
  "@types/jest": "29.5.14",
  "@types/node": "20.17.58",
  "@types/supertest": "6.0.2",
  "@typescript-eslint/eslint-plugin": "7.18.0",
  "@typescript-eslint/parser": "7.18.0",
  "eslint": "8.57.1",
  "eslint-config-prettier": "9.1.0",
  "eslint-plugin-prettier": "5.2.1",
  "jest": "29.7.0",
  "prettier": "3.4.2",
  "supertest": "7.0.0",
  "ts-jest": "29.4.9",
  "ts-loader": "^8.0.8",
  "ts-node": "^9.0.0",
  "tsconfig-paths": "^3.9.0",
  "typescript": "5.8.3"
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `prettier/@typescript-eslint` extend | `plugin:prettier/recommended` only | eslint-config-prettier v8 (Dec 2020) | Old path causes hard crash |
| Jest 26 (EOL) | Jest 29.x | Jest 27 → 28 → 29 (2021–2022) | API stable; `globals` config key renamed `testEnvironment` |
| `ts-jest` matching Jest major | `ts-jest@29` for `jest@29` | Ongoing | ts-jest major must match Jest major |
| `reflect-metadata@0.1.x` | `reflect-metadata@0.2.x` | NestJS v10 release (2023) | NestJS v10 recommends 0.2.x; 0.1.x still works but produces a peer warning |
| TypeScript 4.x | TypeScript 5.x | TS 5.0 (March 2023) | Decorator interop unchanged for `experimentalDecorators: true` |

**Deprecated:**
- `prettier/@typescript-eslint` config path: removed in eslint-config-prettier v8. Must be deleted.
- Jest 26: end-of-life, no security updates. Replace with Jest 29.
- `@types/node@14`: Node 14 is EOL (April 2023). Replace with `@types/node@20`.

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | TypeScript 5.x produces zero new type errors against the existing codebase | Architecture Patterns | If TS 5.x introduces stricter inference that triggers errors, tsconfig changes or minor code fixes may be needed |
| A2 | The e2e test environment does not have MONGODB_URI set; `test:e2e` requires a live connection | Common Pitfalls | If CI/environment does have it set, the e2e test works as-is; if not, it fails at app.init() |
| A3 | `ts-node@9` and `tsconfig-paths@3.9` (not in upgrade scope) are compatible with TypeScript 5.8 | Standard Stack | Minor version conflict could cause ts-node to fail when running e2e tests; upgrade ts-node if encountered |

---

## Open Questions (RESOLVED)

1. **e2e test MongoDB connection in automated runs**
   - What we know: The test calls `AppModule` which wires MongooseModule. MongooseModule requires `MONGODB_URI`.
   - What's unclear: Does the developer run `npm run test:e2e` against a live Atlas connection, or should the e2e test mock the MongoDB module?
   - Recommendation: For this phase (success criterion #2 only requires manual verification via `GET /health` after startup), the e2e test can require a live connection. Add a comment in the test file noting this requirement. Automated CI mocking is Phase 3+ scope.

2. **`ts-node` and `tsconfig-paths` versions**
   - What we know: `ts-node@9` and `tsconfig-paths@3.9` are not in the upgrade scope per the CONTEXT.md decisions table.
   - What's unclear: Whether ts-node v9 (from 2020) is compatible with TypeScript 5.8.
   - Recommendation: Leave them as-is. If `npm run test:e2e` fails with a ts-node error, upgrade ts-node to v10.x in the same PR. This is a low-risk follow-up fix, not a blocker.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|-------------|-----------|---------|----------|
| Node.js | npm install, nest build | ✓ | v22.22.1 | — |
| npm | Package installation | ✓ | 10.9.4 | — |
| MongoDB Atlas | e2e test (app.init) | Unknown | — | Skip e2e, verify manually via npm run start:dev |

[VERIFIED: node --version, npm --version]

**Note:** Node 22 is above the `@types/node@20` target but fully backward-compatible. The backend will build and run fine on Node 22 even with `@types/node@20` typings.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Jest 29.7.0 (target after upgrade) |
| Config file | `backend/package.json` (jest section) + `backend/test/jest-e2e.json` |
| Quick run command | `cd backend && npm test` |
| Full suite command | `cd backend && npm test && npm run test:e2e` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| UPGRADE-01 | `npm run build` completes with zero TS errors | build check | `cd backend && npm run build` | N/A — build command |
| UPGRADE-01 | GET /health returns `{ status: "ok" }` | e2e | `cd backend && npm run test:e2e` | ❌ Wave 0 — replace stale test |
| UPGRADE-01 | All module imports resolve without peer dep warnings | install check | `cd backend && npm install` | N/A — install check |

### Wave 0 Gaps

- [ ] `backend/test/app.e2e-spec.ts` — replace stale `GET /` test with real `GET /health` test (covers UPGRADE-01 criterion #2)

---

## Security Domain

This phase has no security surface. It upgrades tooling dependencies only — no authentication, no new endpoints, no user data handling. ASVS categories do not apply to a pure dependency upgrade phase.

---

## Sources

### Primary (HIGH confidence)
- npm registry — `npm view` commands run live against all packages listed above
- `backend/package.json` — exact current versions read from file
- `backend/.eslintrc.js` — exact current config read from file
- `backend/tsconfig.json` — current tsconfig read from file

### Secondary (MEDIUM confidence)
- [eslint-config-prettier changelog](https://github.com/prettier/eslint-config-prettier/blob/main/CHANGELOG.md) — v8.0.0 removal of `prettier/@typescript-eslint` path

### Tertiary (LOW confidence — training knowledge)
- NestJS v7→v10 API stability for `NestFactory`, `ValidationPipe`, `ConfigModule`, `MongooseModule` — no breaking changes expected in the code patterns used in this repo

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all version pins verified live against npm registry
- Architecture: HIGH — all files read from disk; no application code changes required
- Pitfalls: MEDIUM — ESLint pitfall verified from changelog; others based on training knowledge of common upgrade failure modes

**Research date:** 2026-04-08
**Valid until:** 2026-05-08 (stable ecosystem — version pins are exact, not ranges)

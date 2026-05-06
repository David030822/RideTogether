---
phase: 02-nestjs-upgrade
reviewed: 2026-04-09T14:00:00Z
depth: standard
files_reviewed: 6
files_reviewed_list:
  - backend/.eslintrc.js
  - backend/package.json
  - backend/src/app.module.spec.ts
  - backend/test/app.e2e-spec.ts
  - backend/test/jest-e2e-setup.js
  - backend/test/jest-e2e.json
findings:
  critical: 0
  warning: 3
  info: 3
  total: 6
status: issues_found
---

# Phase 02: Code Review Report

**Reviewed:** 2026-04-09T14:00:00Z
**Depth:** standard
**Files Reviewed:** 6
**Status:** issues_found

## Summary

This phase upgraded the NestJS backend from v7 to v10, refreshed all dependency versions, fixed the ESLint configuration, and replaced a stale scaffold e2e test with a real `GET /health` test. The code is structurally sound and the test design is solid. Three warnings require attention before these files can be considered fully correct, with three lower-priority info items noted as well.

The most impactful issue is that `npm install` has not been re-run after the version bumps: the installed `node_modules` contains Jest 26 and ts-jest 26, while `package.json` declares Jest 29 and ts-jest 29. This means `npm test` and `npm run test:e2e` will silently run against the wrong toolchain until `npm install` is executed. The second warning is a version mismatch for `ts-node` (`^9.0.0` is declared but `ts-node@10` is the minimum supported version for NestJS v10 + TypeScript 5.x). The third is a dead rule reference in `.eslintrc.js` that may surface as a lint warning on stricter setups.

---

## Warnings

### WR-01: `node_modules` is stale — Jest 26 / ts-jest 26 installed despite package.json declaring Jest 29 / ts-jest 29

**File:** `backend/package.json:49-50`

**Issue:** After the version bumps in `package.json`, `npm install` was not re-run. The installed `node_modules` resolves Jest to `26.6.3` (invalid against the declared `29.7.0`) and ts-jest to `26.5.6` (invalid against the declared `29.4.9`). Running `npm test` or `npm run test:e2e` right now will execute under Jest 26, which does not support the Jest 29 configuration options (e.g., `testEnvironment: node` in `jest-e2e.json` is fine, but ts-jest 26 does not understand ts-jest 29 configuration keys). The `npm ls` output confirms this with `invalid` markers on both packages.

**Fix:** Run `npm install` from the `backend/` directory before committing or running any tests:
```bash
cd backend && npm install
```

After install, verify with `npm ls jest ts-jest ts-node --depth=0` — all three should show no `invalid` markers.

---

### WR-02: `ts-node` pinned to `^9.0.0` — incompatible with TypeScript 5.x + NestJS v10 decorator metadata

**File:** `backend/package.json:54`

**Issue:** `ts-node@^9.0.0` resolves to `9.1.1` (the last v9 release). The `test:debug` script in `package.json` runs via ts-node directly:
```
node --inspect-brk -r tsconfig-paths/register -r ts-node/register ...
```
ts-node v9 does not fully support TypeScript 5.x and lacks the `--transpileOnly` and `@swc/core` transpiler improvements introduced in v10. More critically, NestJS v10 + TypeScript 5.x with `emitDecoratorMetadata: true` in `tsconfig.json` is the combination that has known breakage with ts-node v9 on certain decorator-heavy entry points. The NestJS v10 migration guide explicitly lists ts-node `^10.0.0` as the minimum.

**Fix:** Update `ts-node` to `^10.9.2` (current latest):
```json
"ts-node": "^10.9.2"
```
Then re-run `npm install`. No other changes are needed — ts-node v10 is a drop-in replacement for this project's usage pattern (CommonJS, no SWC).

---

### WR-03: Dead rule `@typescript-eslint/interface-name-prefix` in `.eslintrc.js`

**File:** `backend/.eslintrc.js:20`

**Issue:** The rule `@typescript-eslint/interface-name-prefix` was removed in `@typescript-eslint` v4. The project now uses `@typescript-eslint/eslint-plugin@7.18.0`. With `eslint@8.x`, referencing an unknown rule in `rules` produces a lint warning by default (`Definition for rule ... was not found`). While this does not currently fail CI (the rule is set to `'off'`), it will surface as noise in lint output and may become an error if `--max-warnings 0` is ever added to the lint script.

**Fix:** Remove the dead rule entry from `.eslintrc.js`:
```js
rules: {
  // '@typescript-eslint/interface-name-prefix': 'off',  // removed in v4 — delete this line
  '@typescript-eslint/explicit-function-return-type': 'off',
  '@typescript-eslint/explicit-module-boundary-types': 'off',
  '@typescript-eslint/no-explicit-any': 'off',
},
```

---

## Info

### IN-01: e2e test requires a live MongoDB connection with no fallback documentation

**File:** `backend/test/app.e2e-spec.ts:10-17`

**Issue:** `app.e2e-spec.ts` imports `AppModule` directly with no mocking. `AppModule` calls `MongooseModule.forRootAsync`, which opens a real TCP connection to the `MONGODB_URI` in `.env`. The test will hang for `serverSelectionTimeoutMS` (5 seconds, set in `app.module.ts`) and then fail if the Atlas cluster is unreachable. There is no `globalSetup`/`globalTeardown` in `jest-e2e.json`, no environment variable guard, and no README note documenting this requirement. This is fine for a portfolio project with a persistent Atlas M0 cluster, but it is a hidden environmental dependency that makes CI setup non-obvious.

**Fix (documentation only):** Add a comment at the top of the file or in a `README-e2e.md` noting the requirement:
```ts
// Requires MONGODB_URI in backend/.env pointing to a reachable MongoDB instance.
// Run: npm run test:e2e
```
Alternatively, add an environment check to `jest-e2e-setup.js`:
```js
if (!process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI must be set to run e2e tests. Check backend/.env.');
}
```

---

### IN-02: `jest-e2e-setup.js` polyfill is a permanent no-op on Node 16+

**File:** `backend/test/jest-e2e-setup.js:2`

**Issue:** The `performance` global has been available natively in Node.js since v16.0.0. The project's `@types/node@20.x` and the CI baseline (Node 20 LTS is the NestJS v10 recommended runtime) both provide `performance` globally. The `typeof performance === 'undefined'` guard means the polyfill never executes on Node 16+. The file is not harmful — it is a correct defensive guard — but it carries maintenance cost (it is a `setupFiles` entry that loads on every e2e run) for zero actual benefit on any supported Node version.

**Fix:** If the project does not need to support Node < 16, remove the file and its reference from `jest-e2e.json`:
```json
// Remove this line from jest-e2e.json:
"setupFiles": ["<rootDir>/jest-e2e-setup.js"]
```
If there is any possibility of running on Node 14 (e.g., legacy CI runners), keep the file as-is.

---

### IN-03: `app.module.spec.ts` test for `uri` uses bracket notation against a typed return value

**File:** `backend/src/app.module.spec.ts:103`

**Issue:** The assertion `expect(result['uri']).toBe('mongodb://localhost/test')` uses bracket notation to access `uri` on the value returned by `useFactory`. The `ForRootAsyncOptions` type declares `useFactory` as returning `Record<string, unknown>`, so bracket notation is technically correct, but accessing `result.uri` with a more precise return type (e.g., `{ uri: string; maxPoolSize: number; ... }`) would make the assertion more readable and would catch property renames at the TypeScript level rather than only at test runtime.

This is cosmetic for a portfolio project. No functional impact.

**Fix (optional):**
```ts
type MongooseFactoryResult = {
  uri: string;
  maxPoolSize: number;
  serverSelectionTimeoutMS: number;
  socketTimeoutMS: number;
};

type ForRootAsyncOptions = {
  useFactory: (cs: ConfigService) => MongooseFactoryResult;
  inject: unknown[];
};
// Then: expect(result.uri).toBe('mongodb://localhost/test');
```

---

_Reviewed: 2026-04-09T14:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

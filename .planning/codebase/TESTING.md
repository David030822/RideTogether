# Testing

**Analysis date:** 2026-06-12

## Framework

- **Jest** v29.7.0 + **ts-jest** v29.4.9 (backend only — mobile and web have zero tests).
- **Supertest** v7.0.0 for HTTP-level e2e assertions.
- **@nestjs/testing** for module compilation in unit tests.

## Commands (run in `backend/`)

```bash
npm run test          # unit tests (*.spec.ts under src/)
npm run test:watch    # watch mode
npm run test:cov      # coverage report → backend/coverage/
npm run test:e2e      # e2e suite (backend/test/, jest-e2e.json config)
npm run test:debug    # inspector + --runInBand
```

## Configuration

- Unit: inline `jest` block in `backend/package.json` — `rootDir: "src"`, `testRegex: ".*\\.spec\\.ts$"`, `testEnvironment: "node"`, coverage collected from all `src/**/*.ts`.
- E2E: `backend/test/jest-e2e.json` with setup file `backend/test/jest-e2e-setup.js`.

## Structure

**Unit tests co-located** with source, `.spec.ts` suffix:
- `backend/src/auth/auth.service.spec.ts`
- `backend/src/auth/auth.controller.spec.ts`
- `backend/src/app.module.spec.ts`
- `backend/src/health/health.controller.spec.ts`
- `backend/src/rides/schemas/ride.schema.spec.ts`

**E2E tests** in `backend/test/`:
- `app.e2e-spec.ts`, `auth.e2e-spec.ts`

**Suite shape** — nested `describe()` per method, behavior-stated `it()` blocks (from `auth.service.spec.ts`):
```ts
describe('AuthService', () => {
  describe('register()', () => {
    it('returns { token } for a new user', async () => { ... });
    it('throws ConflictException for duplicate email', async () => { ... });
    it('calls bcrypt.hash with cost factor 12', async () => { ... });
  });
  describe('login()', () => {
    it('throws UnauthorizedException for wrong password', async () => { ... });
  });
});
```

## Patterns

- **Mocking:** `jest.mock()` for modules (e.g. bcrypt), `jest.fn()` for Mongoose model methods; spies capture module wiring in `app.module.spec.ts`.
- **Module setup:** `Test.createTestingModule()` in `beforeEach`, with provider overrides for models; `beforeAll`/`afterAll` handle app boot/teardown in e2e.
- **Async:** `async/await` throughout; error paths asserted with `await expect(...).rejects.toThrow(ConflictException)`.
- **Assertions:** `expect.objectContaining()` for partial object matching; HTTP e2e via `supertest` request chains asserting status + body.

## Coverage State

- 5 spec files + 2 e2e files cover the auth module, health, app wiring, and ride schema.
- **Untested:** `rides.service.ts` (615 lines — heaviest logic in the app), `rides.controller.ts`, entire bikes module, all mobile code.
- No CI pipeline detected — tests run locally only.

## Adding Tests

- New backend unit test: co-locate `<name>.spec.ts` next to source; mock Mongoose models via provider overrides.
- New e2e flow: add `<flow>.e2e-spec.ts` in `backend/test/`; follows `auth.e2e-spec.ts` pattern (boot full app, supertest against HTTP server).
- Mobile testing not set up — would need `jest-expo` preset if introduced.

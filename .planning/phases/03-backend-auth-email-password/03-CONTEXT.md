# Phase 3: Backend Auth (Email/Password) - Context

**Gathered:** 2026-04-09
**Status:** Ready for planning

<domain>
## Phase Boundary

Build the backend authentication layer: POST /auth/register, POST /auth/login, GET /auth/me, JwtAuthGuard. The User schema is designed from day one for multi-provider (email/password now; Google and Apple slots in Phases 6–7). No mobile work, no refresh tokens, no password reset.

</domain>

<decisions>
## Implementation Decisions

### User schema — multi-provider design
- **D-01:** Flat nullable fields, not a provider sub-array
- Schema fields: `email` (required, unique), `passwordHash` (string | null), `googleId` (string | null), `appleId` (string | null), `name` (string)
- `googleId` and `appleId` fields are declared now but unused until Phases 6–7 — no migration needed later
- Email must always be present (even for social logins, we capture it from the provider token)

### JWT token lifespan
- **D-02:** 30 days — demo-friendly, no re-login friction during evaluation
- No refresh token strategy (explicitly out of scope per REQUIREMENTS.md)
- JWT payload: `{ sub: userId, email }` — minimal, no roles needed for this milestone

### GET /auth/me response shape
- **D-03:** Standard profile: `{ id, email, name, createdAt }`
- Do NOT expose `passwordHash`, `googleId`, `appleId`, `__v`, `updatedAt`
- Phase 4 mobile SessionProvider uses this response to hydrate the user session context

### Validation and error responses
- **D-04:** `class-validator` decorators on DTOs + `ValidationPipe` registered globally in `main.ts`
- Register DTOs: `{ email: @IsEmail(), password: @MinLength(8) }`
- Login DTOs: `{ email: @IsEmail(), password: @IsString() }`
- 400 errors use NestJS default shape: `{ statusCode, message: string[], error }` — Phase 5 mobile forms will parse the `message` array
- 409 for duplicate email on register (throw `ConflictException`)
- 401 for bad credentials on login (throw `UnauthorizedException`)

### Claude's Discretion
- bcrypt salt rounds (12 is a reasonable default)
- Module file/folder structure within the auth module
- Exact `@nestjs/jwt` and `@nestjs/passport` package versions (use latest compatible with NestJS v10)
- Whether to use `passport-local` or implement a custom local strategy

</decisions>

<specifics>
## Specific Ideas

- No specific UX references — this is a backend-only phase
- The `/auth/me` response shape was chosen to give Phase 4 enough to build the session context without over-exposing internal fields

</specifics>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements and phase scope
- `.planning/REQUIREMENTS.md` §Authentication — Email/Password — AUTH-01 and AUTH-02 acceptance criteria
- `.planning/ROADMAP.md` §Phase 3 — Success Criteria (5 items, including duplicate email 409 and wrong-credential 401 behavior)

### Out of scope (do not implement)
- `.planning/REQUIREMENTS.md` §Out of Scope — password reset, email verification, biometrics, refresh token rotation are all explicitly deferred

### Existing codebase
- `backend/src/app.module.ts` — Where AuthModule must be imported; pattern for adding modules
- `backend/src/rides/schemas/ride.schema.ts` — Established `@Schema`/`@Prop` pattern; User schema must follow the same conventions
- `backend/src/health/health.controller.ts` — Example of a controller using `@InjectConnection()`

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `MongooseModule.forFeature()` pattern from RidesModule — AuthModule will use same pattern to register UserModel
- `ConfigModule` is already global — AuthModule can inject `ConfigService` to read `JWT_SECRET` without re-importing ConfigModule

### Established Patterns
- `@Schema({ timestamps: true })` + `SchemaFactory.createForClass()` — User schema must follow this pattern
- `Types.ObjectId` refs — RideSchema already refs `User` by `creatorId`; User schema is the missing other half
- Controller returns plain objects (no `@Res()` decorator) — follow same pattern in AuthController

### Integration Points
- `app.module.ts` — AuthModule added to `imports[]` array
- `main.ts` — `ValidationPipe` registered globally here (new work for this phase)
- `backend/.env` — `JWT_SECRET` must be added (alongside existing `MONGODB_URI`)

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 03-backend-auth-email-password*
*Context gathered: 2026-04-09*

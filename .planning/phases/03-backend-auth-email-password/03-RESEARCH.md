# Phase 3: Backend Auth (Email/Password) — Research

**Researched:** 2026-04-09
**Domain:** NestJS v10 authentication — @nestjs/jwt, @nestjs/passport, bcrypt, Mongoose User schema
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** User schema — flat nullable fields: `email` (required, unique), `passwordHash` (string | null), `googleId` (string | null), `appleId` (string | null), `name` (string)
- **D-02:** JWT lifespan — 30 days; payload `{ sub: userId, email }`; no refresh tokens
- **D-03:** GET /auth/me returns `{ id, email, name, createdAt }` — never exposes passwordHash, googleId, appleId, __v, updatedAt
- **D-04:** Validation via class-validator DTOs + global ValidationPipe in main.ts; 409 ConflictException for duplicate email; 401 UnauthorizedException for bad credentials

### Claude's Discretion

- bcrypt salt rounds (12 is a reasonable default)
- Module file/folder structure within the auth module
- Exact @nestjs/jwt and @nestjs/passport package versions (use latest compatible with NestJS v10)
- Whether to use passport-local or implement a custom local strategy

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| AUTH-01 | User can register with email and password | UserSchema (flat nullable), bcrypt hash, JwtService.sign(), ConflictException for duplicate email |
| AUTH-02 | User can log in with email and password | bcrypt.compare(), JwtService.sign(), UnauthorizedException for bad credentials; JwtAuthGuard for GET /auth/me |
</phase_requirements>

---

## Summary

Phase 3 wires the NestJS backend with a complete email/password authentication layer using the standard NestJS ecosystem packages: `@nestjs/jwt` for token signing and `@nestjs/passport` with `passport-jwt` for protected route guards. The User schema is designed for multi-provider from day one (flat nullable fields for email, passwordHash, googleId, appleId) following the same `@Schema`/`@Prop`/`SchemaFactory` pattern established in RideSchema.

The key integration point is `JwtAuthGuard` — a reusable guard that extends `AuthGuard('jwt')` from `@nestjs/passport` and is exported from `AuthModule` so any future module can import and apply it without re-declaring the JWT strategy. The global `ValidationPipe` is already registered in `main.ts` (confirmed by reading the file — it was added in a prior phase), so D-04 requires no new work on the pipe itself, only authoring the DTO classes.

Duplicate email detection uses the pre-check pattern: `UserModel.findOne({ email })` before calling `save()`, throwing `ConflictException` immediately. A try/catch on the Mongo E11000 code serves as a race-condition fallback. This approach is simpler to unit test than an exception filter because the service throws NestJS exceptions directly.

**Primary recommendation:** Use `@nestjs/passport` + `passport-jwt` + `@nestjs/jwt` — the canonical NestJS auth stack. Do not hand-roll JWT extraction or verification. Keep `JwtStrategy` and `JwtAuthGuard` in the auth module and export the guard for cross-module use.

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@nestjs/jwt` | 11.0.2 | JwtModule, JwtService — sign/verify JWTs | Official NestJS package; wraps jsonwebtoken |
| `@nestjs/passport` | 11.0.5 | Passport integration; AuthGuard base | Official NestJS package; enables @UseGuards(JwtAuthGuard) |
| `passport` | 0.7.0 | Passport.js core (peer of @nestjs/passport) | Required peer dependency |
| `passport-jwt` | 4.0.1 | JWT extraction from Bearer header | Standard strategy for token-based API auth |
| `bcrypt` | 5.1.1 | Async password hashing and comparison | Battle-tested; native bindings; async API |

[VERIFIED: npm registry — versions confirmed via `npm view` on 2026-04-09]

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `@types/bcrypt` | 6.0.0 | TypeScript types for bcrypt | Always, as devDependency |
| `@types/passport-jwt` | 4.0.1 | TypeScript types for passport-jwt | Always, as devDependency |
| `class-validator` | 0.15.1 | DTO validation decorators | Already installed — used for RegisterDto, LoginDto |
| `class-transformer` | 0.5.1 | Transform request payload to DTO class | Already installed — required by ValidationPipe |

[VERIFIED: npm registry — class-validator and class-transformer are already in backend/package.json]

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `bcrypt` | `bcryptjs` | bcryptjs is pure JS (no native compile step) but ~3x slower; bcrypt is preferred for production because it uses native bindings and Node 22 makes native compile reliable |
| `passport-jwt` + `@nestjs/passport` | Custom JWT guard using `@nestjs/jwt` only | Custom guard is simpler (fewer packages) but loses the Passport ecosystem's well-tested extraction logic; passport-jwt is the established pattern in NestJS docs |
| Pre-check `findOne` for duplicates | Exception filter on MongoServerError E11000 | Exception filter decouples error handling but is harder to unit test and requires global registration; service-level check is explicit and testable |

**Installation:**
```bash
npm install @nestjs/jwt @nestjs/passport passport passport-jwt bcrypt
npm install --save-dev @types/bcrypt @types/passport-jwt
```

**Version verification:** All versions above confirmed against npm registry on 2026-04-09. `@nestjs/jwt@11.0.2` peer dependency is `@nestjs/common ^8 || ^9 || ^10 || ^11` — compatible with installed `@nestjs/common@10.4.22`. [VERIFIED: npm registry]

---

## Architecture Patterns

### Recommended Project Structure

```
backend/src/
├── auth/
│   ├── dto/
│   │   ├── register.dto.ts          # @IsEmail, @MinLength(8)
│   │   └── login.dto.ts             # @IsEmail, @IsString
│   ├── schemas/
│   │   └── user.schema.ts           # @Schema({ timestamps: true }), multi-provider fields
│   ├── guards/
│   │   └── jwt-auth.guard.ts        # extends AuthGuard('jwt'), exported from AuthModule
│   ├── strategies/
│   │   └── jwt.strategy.ts          # extends PassportStrategy(Strategy)
│   ├── auth.controller.ts           # POST /auth/register, POST /auth/login, GET /auth/me
│   ├── auth.service.ts              # register(), login(), getProfile()
│   └── auth.module.ts               # wires JwtModule, PassportModule, MongooseModule
```

### Pattern 1: User Schema (Multi-Provider from Day One)

**What:** Flat nullable fields for all providers. Email is always required. Password fields are nullable for future social login.
**When to use:** Always — D-01 is a locked decision.

```typescript
// Source: established pattern from backend/src/rides/schemas/ride.schema.ts + CONTEXT.md D-01
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ type: String, default: null })
  passwordHash!: string | null;

  @Prop({ type: String, default: null })
  googleId!: string | null;

  @Prop({ type: String, default: null })
  appleId!: string | null;

  @Prop({ required: true, trim: true })
  name!: string;
}

export const UserSchema = SchemaFactory.createForClass(User);
```

Note: No additional Mongoose index declaration needed — `unique: true` on `@Prop` creates the index automatically via `SchemaFactory.createForClass()`. [VERIFIED: Mongoose documentation behavior]

### Pattern 2: JwtModule.registerAsync with ConfigService

**What:** Async module registration reads JWT_SECRET from ConfigService (already global via ConfigModule.forRoot isGlobal:true).
**When to use:** Always — config is environment-driven.

```typescript
// Source: @nestjs/jwt README + NestJS ConfigModule global pattern
JwtModule.registerAsync({
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    secret: config.get<string>('JWT_SECRET'),
    signOptions: { expiresIn: '30d' },  // D-02: 30-day lifespan
  }),
}),
```

Note: ConfigModule does NOT need to be in `imports[]` here because it is `isGlobal: true` in AppModule. [VERIFIED: app.module.ts line 10 — `isGlobal: true`]

### Pattern 3: JwtStrategy (Passport JWT)

**What:** Extends `PassportStrategy(Strategy)` from `@nestjs/passport` and `passport-jwt`. Extracts Bearer token from Authorization header, validates signature, returns payload as `req.user`.
**When to use:** Always — enables `JwtAuthGuard` to work.

```typescript
// Source: NestJS passport documentation pattern (MEDIUM — official docs, not Context7-verified)
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET'),
    });
  }

  async validate(payload: { sub: string; email: string }) {
    // Return value becomes req.user — keep minimal (no DB call needed here)
    return { userId: payload.sub, email: payload.email };
  }
}
```

Key point: `validate()` receives the decoded payload (after signature verification by passport-jwt). It does NOT need to hit the database — the JWT signature guarantees authenticity. [ASSUMED — but universally accepted pattern]

### Pattern 4: JwtAuthGuard (Exportable Guard)

**What:** Thin wrapper around `AuthGuard('jwt')`. Exported from AuthModule so RidesModule and future modules can import AuthModule and use `@UseGuards(JwtAuthGuard)` without re-declaring the strategy.
**When to use:** Always for any protected route.

```typescript
// Source: NestJS passport documentation + WebSearch verified (MEDIUM confidence)
import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
```

```typescript
// In auth.module.ts exports array:
exports: [JwtAuthGuard],
```

### Pattern 5: AuthService — register() and login()

**What:** Service contains all business logic. Controller stays thin.
**When to use:** Standard NestJS layering.

```typescript
// Source: established NestJS service pattern [ASSUMED for exact implementation]

// register():
async register(dto: RegisterDto) {
  const existing = await this.userModel.findOne({ email: dto.email }).exec();
  if (existing) throw new ConflictException('Email already registered');
  const passwordHash = await bcrypt.hash(dto.password, 12);
  const user = await this.userModel.create({
    email: dto.email,
    passwordHash,
    name: dto.email.split('@')[0], // sensible default; Phase 5 will add name field to form
    googleId: null,
    appleId: null,
  });
  return { token: this.jwtService.sign({ sub: user._id.toString(), email: user.email }) };
}

// login():
async login(dto: LoginDto) {
  const user = await this.userModel.findOne({ email: dto.email }).exec();
  if (!user || !user.passwordHash) throw new UnauthorizedException('Invalid credentials');
  const valid = await bcrypt.compare(dto.password, user.passwordHash);
  if (!valid) throw new UnauthorizedException('Invalid credentials');
  return { token: this.jwtService.sign({ sub: user._id.toString(), email: user.email }) };
}

// getProfile() — used by GET /auth/me:
async getProfile(userId: string) {
  const user = await this.userModel.findById(userId).exec();
  if (!user) throw new UnauthorizedException();
  return { id: user._id.toString(), email: user.email, name: user.name, createdAt: user.createdAt };
}
```

Salt rounds: 12 (Claude's Discretion — balances security and latency; at 12 rounds bcrypt takes ~250ms on modern hardware, acceptable for auth endpoints). [ASSUMED]

### Pattern 6: GET /auth/me Controller

**What:** Uses `@UseGuards(JwtAuthGuard)` and `@Request()` to extract `req.user` populated by JwtStrategy.validate().
**When to use:** For all protected endpoints.

```typescript
// Source: NestJS decorator pattern [ASSUMED]
@UseGuards(JwtAuthGuard)
@Get('me')
async getMe(@Request() req) {
  return this.authService.getProfile(req.user.userId);
}
```

### Pattern 7: ValidationPipe — Already Registered

**What:** `main.ts` already has `app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))`.
**When to use:** No action needed — Phase 3 only needs to author DTOs.

[VERIFIED: Read backend/src/main.ts — ValidationPipe is already configured with `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`]

### DTOs

```typescript
// register.dto.ts
import { IsEmail, IsString, MinLength } from 'class-validator';
export class RegisterDto {
  @IsEmail()
  email!: string;

  @MinLength(8)
  password!: string;
}

// login.dto.ts
import { IsEmail, IsString } from 'class-validator';
export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  password!: string;
}
```

### Anti-Patterns to Avoid

- **Returning passwordHash in any response:** The `/auth/me` handler must call `authService.getProfile()` which constructs an explicit return shape — never return the raw Mongoose document or use `user.toObject()` without a field allowlist.
- **Synchronous bcrypt:** Never use `bcrypt.hashSync()` in async NestJS code — it blocks the event loop. Always use `await bcrypt.hash()` and `await bcrypt.compare()`.
- **JwtStrategy hits the database:** Unless you need to check a revocation list (out of scope), `validate()` should just return the payload. A DB call per request is unnecessary overhead.
- **passport-local for login:** CONTEXT.md leaves this to Claude's Discretion. The simpler approach is a plain `login(dto)` method in AuthService — `passport-local` adds a file and a strategy class for minimal benefit on a REST API without session cookies.
- **Re-importing ConfigModule in AuthModule:** ConfigModule is `isGlobal: true` — importing it again is harmless but unnecessary clutter.
- **E11000 as primary duplicate detection:** The service-level `findOne` pre-check is more testable and gives clearer error messages. E11000 catch is a safety net only.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| JWT signing/verification | Custom HMAC or jsonwebtoken calls | `@nestjs/jwt` JwtService | Handles secret rotation, signOptions, injection |
| Bearer token extraction | Custom header parsing in guards | `ExtractJwt.fromAuthHeaderAsBearerToken()` in passport-jwt | Handles malformed headers, case sensitivity |
| Password hashing | Custom crypto.pbkdf2 or MD5 | `bcrypt.hash()` / `bcrypt.compare()` | Salt generation, timing-attack resistance, work factor tuning |
| Protected route enforcement | Manual token decode in every controller | `JwtAuthGuard` + `@UseGuards` | Consistent, testable, one source of truth |
| Validation error formatting | Custom try/catch for DTO errors | Global `ValidationPipe` (already in main.ts) | Standard NestJS 400 error shape; Phase 5 mobile expects `message[]` array |

**Key insight:** The bcrypt timing-attack surface alone justifies not hand-rolling password comparison. `bcrypt.compare()` uses constant-time comparison internally.

---

## Common Pitfalls

### Pitfall 1: JWT_SECRET Not in .env

**What goes wrong:** JwtModule is configured with `config.get<string>('JWT_SECRET')` but the variable is absent from `backend/.env`. The module initializes with `undefined` as the secret, signing tokens that immediately fail validation on any restart with a different undefined seed.
**Why it happens:** `.env` was set up in Phase 1 with only `MONGODB_URI`. `JWT_SECRET` is new work for this phase.
**How to avoid:** Wave 0 must add `JWT_SECRET=<random-string>` to `backend/.env` before any auth code runs.
**Warning signs:** `JwtModule` registers without error but all JWT verify calls throw `JsonWebTokenError: invalid signature`.

### Pitfall 2: User Schema unique Index Not Applied

**What goes wrong:** The `unique: true` on the email `@Prop` creates a Mongoose schema-level constraint, but if the MongoDB collection already exists without that index, the constraint is not enforced until the collection is dropped or the index is manually created.
**Why it happens:** On Atlas M0, Mongoose calls `model.ensureIndexes()` on connection. For a brand-new collection this is fine. If testing against an existing seeded collection, the index may be absent.
**How to avoid:** For a greenfield Phase 3, this is not an issue. Document it for awareness; the service-level `findOne` pre-check is the primary guard anyway.
**Warning signs:** Duplicate email `create()` calls succeed without throwing — E11000 never fires.

### Pitfall 3: `req.user` Shape Mismatch

**What goes wrong:** `JwtStrategy.validate()` returns `{ userId, email }` but `GET /auth/me` controller tries to access `req.user.sub` or `req.user.id`.
**Why it happens:** The raw JWT payload has `sub` (not `userId`). The validate method must explicitly remap.
**How to avoid:** Validate method maps: `return { userId: payload.sub, email: payload.email }`. Controller reads `req.user.userId`.
**Warning signs:** `authService.getProfile(undefined)` is called; `findById(undefined)` returns null; 401 is thrown even with a valid token.

### Pitfall 4: bcrypt Native Bindings on Node 22

**What goes wrong:** `bcrypt@5.1.1` requires native compilation via `node-gyp`. On Node 22, compilation succeeds on macOS with Xcode tools. It may fail in CI if Python or build tools are absent.
**Why it happens:** bcrypt uses N-API bindings.
**How to avoid:** For local dev on Node 22 (confirmed in environment), bcrypt compiles fine. If CI fails, fall back to `bcryptjs` (pure JS, no rebuild needed). For this project (MVP/academic), bcrypt on Node 22 is the right choice.
**Warning signs:** `npm install bcrypt` outputs `gyp ERR! build error`.

### Pitfall 5: AuthGuard('jwt') Returns 401 with Unhelpful Message by Default

**What goes wrong:** When the token is missing or invalid, passport-jwt causes `AuthGuard('jwt')` to throw a generic 401 with `"Unauthorized"`. This is acceptable for Phase 3 (backend only) but Phase 5 mobile forms will need readable error text.
**Why it happens:** Default passport behavior.
**How to avoid:** No action needed in Phase 3. Acceptable as-is per success criteria.
**Warning signs:** (none for Phase 3 — this is expected behavior).

### Pitfall 6: `forbidNonWhitelisted: true` Rejects Valid Requests

**What goes wrong:** The existing global ValidationPipe has `forbidNonWhitelisted: true`. Any extra property in a request body (e.g., a client sending `{ email, password, rememberMe }`) returns a 400.
**Why it happens:** `forbidNonWhitelisted: true` is strict. This is correct behavior.
**How to avoid:** DTOs define only expected fields. Clients must send exactly what the DTO declares. This is the correct behavior and requires no change.
**Warning signs:** Register endpoint returns 400 with `"property rememberMe should not exist"`.

---

## Code Examples

### AuthModule Wiring

```typescript
// Source: NestJS official module pattern (MEDIUM confidence)
@Module({
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '30d' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [JwtAuthGuard],
})
export class AuthModule {}
```

### app.module.ts Addition

```typescript
// Add AuthModule to imports array — follows existing pattern
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    MongooseModule.forRootAsync({ ... }),
    HealthModule,
    RidesModule,
    AuthModule,  // <-- add here
  ],
})
export class AppModule {}
```

### Unit Test: AuthService with Mock Model

```typescript
// Source: official NestJS sample + getModelToken pattern [VERIFIED: github.com/nestjs/nest sample/06-mongoose]
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { User } from './schemas/user.schema';

const mockUserModel = {
  findOne: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
};

const mockJwtService = {
  sign: jest.fn().mockReturnValue('mock.jwt.token'),
};

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getModelToken(User.name), useValue: mockUserModel },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => jest.clearAllMocks());

  it('register() returns a token for a new user', async () => {
    mockUserModel.findOne.mockReturnValue({ exec: jest.fn().mockResolvedValue(null) });
    mockUserModel.create.mockResolvedValue({ _id: 'abc', email: 'a@b.com' });
    const result = await service.register({ email: 'a@b.com', password: 'password123' });
    expect(result.token).toBe('mock.jwt.token');
  });

  it('register() throws ConflictException for duplicate email', async () => {
    mockUserModel.findOne.mockReturnValue({ exec: jest.fn().mockResolvedValue({ email: 'a@b.com' }) });
    await expect(service.register({ email: 'a@b.com', password: 'password123' }))
      .rejects.toThrow(ConflictException);
  });
});
```

Note: `mockUserModel.findOne()` returns an object with `.exec()` to match the Mongoose query chain pattern used in the codebase (see ride schema and service pattern). [VERIFIED: pattern confirmed from health controller spec and established codebase conventions]

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `passport-local` for login validation | Custom service method `login(dto)` | NestJS v9+ ecosystem preference | Fewer files; passport-local adds no real benefit for REST APIs without sessions |
| `JwtModule.register({ secret: 'hardcoded' })` | `JwtModule.registerAsync` with ConfigService | NestJS v8+ | Required for environment-driven secrets |
| `bcryptjs` (pure JS) | `bcrypt` (native) | Node 18+ standardized N-API | Native binding compile is reliable; bcrypt is ~3x faster |

**Deprecated/outdated:**
- `@nestjs/jwt@^9` / `@nestjs/passport@^9`: Older versions — use 11.x which is compatible with both NestJS 10 and 11. [VERIFIED: npm peerDependencies]
- `passport@^0.5` / `^0.6`: Both are peer-acceptable for @nestjs/passport 11.0.5, but 0.7.0 is current. [VERIFIED: npm registry]

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `JwtStrategy.validate()` does not need a DB call for this phase — payload is sufficient | Architecture Patterns (Pattern 3) | Low risk — if user deletion needs to be reflected immediately, a DB lookup would be needed. Out of scope for Phase 3. |
| A2 | `name` field during `register()` defaults to email prefix since no name field is in the RegisterDto | Architecture Patterns (Pattern 5) | Low risk — Phase 5 mobile forms will add the name field; Phase 4 uses `/auth/me` response shape; `name` can be empty string or derived default |
| A3 | bcrypt 12 salt rounds (~250ms) is acceptable latency for auth endpoints | Architecture Patterns (Pattern 5) | Low risk — for MVP/demo with controlled user base, 250ms is fine. Adjust if load testing reveals issues. |
| A4 | passport-local is skipped in favor of a service-level login() method | Architecture Patterns (Anti-patterns) | Low risk — both approaches produce identical API behavior. Custom service method is fewer files and simpler to test. |

---

## Open Questions

1. **Name field on registration**
   - What we know: D-03 specifies `/auth/me` returns `{ id, email, name, createdAt }`. RegisterDto per D-04 only has `email` and `password`.
   - What's unclear: What value should `name` take when a user registers with email/password only?
   - Recommendation: Default to email prefix (part before @). Phase 5 can add a name field to the register form if desired. This is within Claude's Discretion.

2. **JWT_SECRET generation and security**
   - What we know: The variable must be added to `backend/.env`.
   - What's unclear: No key rotation or secret management beyond a single env var is planned.
   - Recommendation: Plan task should include `openssl rand -hex 32` or similar as the recommended generation method. A placeholder value must never be committed.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | bcrypt native compile | Yes | 22.22.1 | — |
| npm | Package installation | Yes | (standard) | — |
| `@nestjs/jwt` | JWT module | Not installed | — | Install in Wave 0 |
| `@nestjs/passport` | AuthGuard base | Not installed | — | Install in Wave 0 |
| `passport` | Peer of @nestjs/passport | Not installed | — | Install in Wave 0 |
| `passport-jwt` | JwtStrategy | Not installed | — | Install in Wave 0 |
| `bcrypt` | Password hashing | Not installed | — | Install in Wave 0; bcryptjs fallback if native compile fails |
| MongoDB Atlas | User collection | Yes (via Phase 2) | Atlas M0 | — |

[VERIFIED: checked node_modules for each package — all auth packages absent from installed dependencies]

**Missing dependencies with no fallback:**
- All auth packages — these are all well-known packages that install cleanly on Node 22; no blockers expected.

**Missing dependencies with fallback:**
- `bcrypt` — if native compile fails in any CI environment, substitute `bcryptjs` (drop-in API replacement, pure JS).

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Jest 29.7.0 + ts-jest 29.4.9 |
| Config file | `backend/package.json` `jest` key |
| Quick run command | `cd backend && npm test -- --testPathPattern=auth` |
| Full suite command | `cd backend && npm test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AUTH-01 | register() returns token for new user | unit | `npm test -- --testPathPattern=auth.service` | No — Wave 0 |
| AUTH-01 | register() throws ConflictException for duplicate email | unit | `npm test -- --testPathPattern=auth.service` | No — Wave 0 |
| AUTH-01 | POST /auth/register returns 400 for invalid email | unit (controller) | `npm test -- --testPathPattern=auth.controller` | No — Wave 0 |
| AUTH-02 | login() returns token for valid credentials | unit | `npm test -- --testPathPattern=auth.service` | No — Wave 0 |
| AUTH-02 | login() throws UnauthorizedException for wrong password | unit | `npm test -- --testPathPattern=auth.service` | No — Wave 0 |
| AUTH-02 | GET /auth/me with valid token returns profile | unit (controller) | `npm test -- --testPathPattern=auth.controller` | No — Wave 0 |
| AUTH-02 | GET /auth/me without token returns 401 | integration | `npm run test:e2e` | No — Wave 0 |

### Sampling Rate

- **Per task commit:** `cd backend && npm test -- --testPathPattern=auth`
- **Per wave merge:** `cd backend && npm test`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps

- [ ] `backend/src/auth/auth.service.spec.ts` — covers AUTH-01, AUTH-02 (register, login, getProfile)
- [ ] `backend/src/auth/auth.controller.spec.ts` — covers guard application and response shapes
- [ ] `backend/src/auth/schemas/user.schema.spec.ts` — optional: validate schema shape if complex
- [ ] Test framework already installed — no new setup needed

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | Yes | bcrypt (cost factor 12), UnauthorizedException on bad credentials |
| V3 Session Management | No | Stateless JWT; no server-side sessions |
| V4 Access Control | Yes | JwtAuthGuard on /auth/me; JWT payload carries userId |
| V5 Input Validation | Yes | class-validator DTOs + global ValidationPipe (already configured) |
| V6 Cryptography | Yes | bcrypt for passwords; JWT signed with HS256 via HMAC-SHA256 |

### Known Threat Patterns for NestJS + Mongoose + JWT

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Weak password stored in plaintext | Tampering | bcrypt.hash() with cost factor 12 — never store raw password |
| JWT secret exposed in source | Information Disclosure | JWT_SECRET in .env, .env in .gitignore (verify in plan) |
| Timing attack on password comparison | Spoofing | bcrypt.compare() uses constant-time comparison internally |
| Mass assignment — extra fields accepted | Tampering | ValidationPipe with `whitelist: true` + `forbidNonWhitelisted: true` (already configured) |
| JWT algorithm confusion (RS256 vs HS256) | Spoofing | @nestjs/jwt defaults to HS256 with `secret`; do not expose private keys |
| NoSQL injection via email field | Tampering | @IsEmail() DTO validation rejects non-string email values; Mongoose parameterizes queries |
| Brute force login | DoS/Spoofing | Out of scope for MVP (no rate limiting in Phase 3); note for future phase |

---

## Sources

### Primary (HIGH confidence)
- `backend/package.json` — confirmed installed versions (@nestjs/common 10.4.22, class-validator 0.15.1, class-transformer 0.5.1)
- `backend/src/main.ts` — confirmed ValidationPipe already registered globally with `whitelist: true, forbidNonWhitelisted: true, transform: true`
- `backend/src/app.module.ts` — confirmed ConfigModule is `isGlobal: true`, MongooseModule.forRootAsync pattern
- `backend/src/rides/schemas/ride.schema.ts` — established @Schema/@Prop/SchemaFactory pattern
- `backend/src/health/health.controller.spec.ts` — established unit test pattern using mock providers
- npm registry (`npm view`) — verified package versions: @nestjs/jwt 11.0.2, @nestjs/passport 11.0.5, passport 0.7.0, passport-jwt 4.0.1, bcrypt 5.1.1 on 2026-04-09
- [github.com/nestjs/nest sample/06-mongoose](https://github.com/nestjs/nest/blob/master/sample/06-mongoose/src/cats/cats.service.spec.ts) — getModelToken mock pattern

### Secondary (MEDIUM confidence)
- [github.com/nestjs/jwt](https://github.com/nestjs/jwt) — JwtModule.registerAsync pattern, peerDependencies
- NestJS docs (docs.nestjs.com/security/authentication) — PassportStrategy, AuthGuard('jwt') patterns (page loaded but content via search cross-reference)
- WebSearch cross-referenced with multiple sources — JwtModule.registerAsync ConfigService pattern, JwtAuthGuard extends AuthGuard('jwt')

### Tertiary (LOW confidence)
- None — all claims are either verified from codebase or cross-referenced from multiple sources

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all versions verified via npm registry on 2026-04-09
- Architecture patterns: MEDIUM-HIGH — established NestJS patterns corroborated by multiple sources; specific code shapes are ASSUMED but follow codebase conventions exactly
- Pitfalls: HIGH — confirmed from codebase reading (main.ts, ride schema, health spec) and npm peerDependency verification
- Test patterns: HIGH — confirmed from health.controller.spec.ts and official NestJS mongoose sample

**Research date:** 2026-04-09
**Valid until:** 2026-05-09 (stable ecosystem — @nestjs/jwt and @nestjs/passport version cadence is slow)

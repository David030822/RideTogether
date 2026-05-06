---
phase: 03-backend-auth-email-password
reviewed: 2026-04-14T00:00:00Z
depth: standard
files_reviewed: 13
files_reviewed_list:
  - backend/src/auth/schemas/user.schema.ts
  - backend/src/auth/dto/register.dto.ts
  - backend/src/auth/dto/login.dto.ts
  - backend/src/auth/auth.service.ts
  - backend/src/auth/auth.service.spec.ts
  - backend/src/auth/strategies/jwt.strategy.ts
  - backend/src/auth/guards/jwt-auth.guard.ts
  - backend/src/auth/auth.module.ts
  - backend/src/auth/auth.controller.ts
  - backend/src/auth/auth.controller.spec.ts
  - backend/test/auth.e2e-spec.ts
  - backend/src/app.module.ts
  - backend/src/app.module.spec.ts
findings:
  critical: 1
  warning: 4
  info: 4
  total: 9
status: issues_found
---

# Phase 03: Code Review Report

**Reviewed:** 2026-04-14
**Depth:** standard
**Files Reviewed:** 13
**Status:** issues_found

## Summary

The auth module is well-structured for an MVP: bcrypt cost factor 12, generic error messages that don't distinguish "wrong password" from "no account," sensitive fields excluded from the profile response, and a global `ValidationPipe` enforcing DTO constraints. Tests cover the primary happy and error paths at both unit and e2e layers.

One critical issue stands out: `JWT_SECRET` is never validated at startup. If the environment variable is absent the secret silently becomes the string `"undefined"`, which means any attacker who knows this can forge valid tokens. Four warnings cover semantic bugs (wrong HTTP status on login, wrong exception type in `getProfile`, missing `name` field in the registration DTO, and an unchecked `any` cast on the `createdAt` field). Four info items note a long token lifetime, a missing auth-integrity constraint in the schema, a typed-`any` on the request object, and a semantically odd e2e assertion.

---

## Critical Issues

### CR-01: `JWT_SECRET` is never validated — absent env var silently produces forgeable tokens

**File:** `backend/src/auth/strategies/jwt.strategy.ts:12` and `backend/src/auth/auth.module.ts:19`

**Issue:** Both call `config.get<string>('JWT_SECRET')` without asserting the value is defined. If `JWT_SECRET` is missing from `.env`, `ConfigService.get` returns `undefined`. The TypeScript cast `as string` in `jwt.strategy.ts` hides this. NestJS/`jsonwebtoken` then signs and verifies tokens with the literal string `"undefined"`. Any attacker aware of this can craft valid JWTs offline and authenticate as any user.

**Fix:** Validate the secret at module initialization and throw if it is absent. In `auth.module.ts`:

```typescript
JwtModule.registerAsync({
  inject: [ConfigService],
  useFactory: (config: ConfigService) => {
    const secret = config.get<string>('JWT_SECRET');
    if (!secret) {
      throw new Error('JWT_SECRET environment variable is not set');
    }
    return {
      secret,
      signOptions: { expiresIn: '30d' },
    };
  },
}),
```

Remove the `as string` cast from `jwt.strategy.ts` and apply the same guard there:

```typescript
constructor(config: ConfigService) {
  const secret = config.get<string>('JWT_SECRET');
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set');
  }
  super({
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    ignoreExpiration: false,
    secretOrKey: secret,
  });
}
```

---

## Warnings

### WR-01: `getProfile` throws `UnauthorizedException` when user is not found — should be `NotFoundException`

**File:** `backend/src/auth/auth.service.ts:67`

**Issue:** When a valid JWT references a user ID that no longer exists in the database, the service throws `UnauthorizedException` (HTTP 401). A 401 response tells the client "your token is invalid or missing," causing it to prompt for re-login unnecessarily. The correct exception for "resource not found" is `NotFoundException` (HTTP 404).

**Fix:**
```typescript
import { Injectable, ConflictException, UnauthorizedException, NotFoundException } from '@nestjs/common';

// ...

async getProfile(userId: string) {
  const user = await this.userModel.findById(userId).exec();
  if (!user) {
    throw new NotFoundException('User not found');
  }
  // ...
}
```

### WR-02: `POST /auth/login` returns HTTP 201 — should return 200

**File:** `backend/src/auth/auth.controller.ts:17` and `backend/test/auth.e2e-spec.ts:68`

**Issue:** NestJS `@Post` handlers default to HTTP 201 Created. A login endpoint does not create a resource — it returns an existing token. Returning 201 is semantically incorrect and can confuse API consumers and REST clients.

**Fix:** Add `@HttpCode(HttpStatus.OK)` to the login handler:
```typescript
import { Controller, Post, Get, Body, Request, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';

@Post('login')
@HttpCode(HttpStatus.OK)
async login(@Body() dto: LoginDto): Promise<{ token: string }> {
  return this.authService.login(dto);
}
```

Update the e2e assertion accordingly:
```typescript
.expect(200);
```

### WR-03: `RegisterDto` has no `name` field — user name is silently auto-derived from email

**File:** `backend/src/auth/dto/register.dto.ts` and `backend/src/auth/auth.service.ts:27`

**Issue:** The `User` schema has `name` as a required field. Rather than accepting a `name` from the client, `auth.service.ts` derives it automatically via `dto.email.split('@')[0]`. This means all users receive a name they cannot control at registration time and cannot change later (no update-profile endpoint exists yet). This is an implicit, undocumented API contract. If the email is `user+alias@domain.com`, the name becomes `user+alias`.

**Fix:** Add an optional or required `name` field to `RegisterDto` and pass it through. For MVP, a default fallback is acceptable but should at minimum be explicit:

```typescript
import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email!: string;

  @MinLength(8)
  password!: string;

  @IsOptional()
  @IsString()
  name?: string;
}
```

Then in `auth.service.ts`:
```typescript
name: dto.name ?? dto.email.split('@')[0],
```

### WR-04: `(user as any).createdAt` bypasses TypeScript — `createdAt` may silently be `undefined`

**File:** `backend/src/auth/auth.service.ts:74`

**Issue:** The `User` schema uses `@Schema({ timestamps: true })`, but the `User` class does not declare `createdAt` and `updatedAt` properties. The `as any` cast hides this gap from the compiler. If Mongoose does not attach the timestamp to the returned document (e.g., in tests using plain mocks), `createdAt` will be `undefined` and returned to the client without any error.

**Fix:** Declare the timestamp fields on the schema class and the `UserDocument` type:

```typescript
// user.schema.ts
@Schema({ timestamps: true })
export class User {
  // ... existing props ...

  // Mongoose timestamps — populated automatically when timestamps: true is set
  createdAt!: Date;
  updatedAt!: Date;
}
```

Then in `auth.service.ts`, remove the cast:
```typescript
return {
  id: user._id.toString(),
  email: user.email,
  name: user.name,
  createdAt: user.createdAt,
};
```

---

## Info

### IN-01: JWT lifetime of 30 days with no revocation mechanism

**File:** `backend/src/auth/auth.module.ts:23`

**Issue:** Tokens expire after 30 days. There is no refresh-token flow, token blocklist, or logout endpoint. A stolen token remains valid until it naturally expires. For a demo/portfolio MVP this is an acceptable trade-off, but it should be a conscious decision.

**Fix:** For MVP, document this as a known limitation. For production-readiness, reduce the access-token lifetime (e.g., `15m`) and introduce a refresh-token flow, or implement a token blocklist (e.g., storing revoked JTIs in Redis or MongoDB).

### IN-02: Schema allows users with all auth identifiers null

**File:** `backend/src/auth/schemas/user.schema.ts:11-19`

**Issue:** `passwordHash`, `googleId`, and `appleId` all default to `null` and none are required. A user document with all three null is technically valid in MongoDB but can never authenticate through any code path. There is no application-level or schema-level guard preventing this state.

**Fix:** For now, ensure service-layer code always sets at least one identifier. For a longer-term fix, consider a pre-save hook or custom validator that enforces at least one non-null auth identifier.

### IN-03: `@Request() req: any` loses type safety on the request object

**File:** `backend/src/auth/auth.controller.ts:23`

**Issue:** Typing the decorated request as `any` disables all type checking on `req.user`. A typo (e.g., `req.user.userID` instead of `req.user.userId`) would silently compile and produce a runtime `undefined`.

**Fix:** Declare a typed interface for the authenticated request:
```typescript
interface AuthenticatedRequest extends Request {
  user: { userId: string; email: string };
}

@UseGuards(JwtAuthGuard)
@Get('me')
async getMe(@Request() req: AuthenticatedRequest) {
  return this.authService.getProfile(req.user.userId);
}
```

### IN-04: e2e cleanup regex pattern uses `$regex` with a JavaScript `RegExp` object

**File:** `backend/test/auth.e2e-spec.ts:37`

**Issue:** The cleanup query passes a JavaScript `RegExp` literal directly to the Mongoose `$regex` operator:
```typescript
email: { $regex: /^e2e-test-/ }
```
Mongoose converts a JS regex to a MongoDB `$regex` query correctly, so this works in practice. However, using the raw MongoDB driver `collection()` method bypasses Mongoose and sends the query directly. The native MongoDB Node.js driver does accept JS regex objects in filter documents, so this is safe, but it is an implicit behavior dependency. An explicit string pattern with `$options` is clearer.

**Fix:**
```typescript
await mongoConnection.collection('users').deleteMany({
  email: { $regex: '^e2e-test-', $options: 'i' },
});
```

---

_Reviewed: 2026-04-14_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

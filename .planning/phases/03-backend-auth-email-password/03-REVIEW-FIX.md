---
phase: 03-backend-auth-email-password
fixed_at: 2026-04-14T00:00:00Z
review_path: .planning/phases/03-backend-auth-email-password/03-REVIEW.md
iteration: 1
findings_in_scope: 5
fixed: 5
skipped: 0
status: all_fixed
---

# Phase 03: Code Review Fix Report

**Fixed at:** 2026-04-14
**Source review:** .planning/phases/03-backend-auth-email-password/03-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 5
- Fixed: 5
- Skipped: 0

## Fixed Issues

### CR-01: JWT_SECRET is never validated — absent env var silently produces forgeable tokens

**Files modified:** `backend/src/auth/auth.module.ts`, `backend/src/auth/strategies/jwt.strategy.ts`
**Commit:** 0a974bd
**Applied fix:** In `auth.module.ts`, replaced the inline factory object with a function body that reads `JWT_SECRET`, throws `Error('JWT_SECRET environment variable is not set')` if absent, then returns the config. In `jwt.strategy.ts`, extracted the config value before `super()`, applied the same guard, and removed the `as string` cast — `secretOrKey` now receives the validated `secret` variable directly.

### WR-01: getProfile throws UnauthorizedException when user is not found — should be NotFoundException

**Files modified:** `backend/src/auth/auth.service.ts`
**Commit:** 6f92ab1
**Applied fix:** Added `NotFoundException` to the `@nestjs/common` import and replaced `throw new UnauthorizedException()` in `getProfile` with `throw new NotFoundException('User not found')`, producing HTTP 404 instead of 401 when a token references a deleted user.

### WR-02: POST /auth/login returns HTTP 201 — should return 200

**Files modified:** `backend/src/auth/auth.controller.ts`, `backend/test/auth.e2e-spec.ts`
**Commit:** 551deb8
**Applied fix:** Added `HttpCode` and `HttpStatus` to the controller import and decorated the `login` handler with `@HttpCode(HttpStatus.OK)`. Updated the SC-3 e2e assertion from `.expect(201)` to `.expect(200)` to match.

### WR-03: RegisterDto has no name field — user name is silently auto-derived from email

**Files modified:** `backend/src/auth/dto/register.dto.ts`, `backend/src/auth/auth.service.ts`
**Commit:** 9a600cb
**Applied fix:** Added `IsOptional` and `IsString` to the `class-validator` import in `RegisterDto` and introduced an optional `name?: string` field with those decorators. Updated `auth.service.ts` to use `dto.name ?? dto.email.split('@')[0]` so a caller-supplied name is preferred with the email-prefix fallback retained.

### WR-04: (user as any).createdAt bypasses TypeScript — createdAt may silently be undefined

**Files modified:** `backend/src/auth/schemas/user.schema.ts`, `backend/src/auth/auth.service.ts`
**Commit:** 4360cf1
**Applied fix:** Added `createdAt!: Date` and `updatedAt!: Date` declarations to the `User` class (without `@Prop` decorators, as Mongoose injects these automatically via `timestamps: true`). Removed the `(user as any)` cast in `auth.service.ts` — `user.createdAt` now resolves through the typed `UserDocument` intersection.

---

_Fixed: 2026-04-14_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_

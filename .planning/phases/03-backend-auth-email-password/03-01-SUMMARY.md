---
phase: 03-backend-auth-email-password
plan: "01"
subsystem: backend-auth
tags: [auth, jwt, bcrypt, mongoose, nestjs, passport]
dependency_graph:
  requires: []
  provides: [AuthModule, AuthService, JwtAuthGuard, UserSchema]
  affects: [backend/src/auth]
tech_stack:
  added: ["@nestjs/jwt@^11.0.2", "@nestjs/passport@^11.0.5", "passport@^0.7.0", "passport-jwt@^4.0.1", "bcrypt@^6.0.0", "@types/bcrypt", "@types/passport-jwt"]
  patterns: ["TDD red-green", "Mongoose schema with @Schema/@Prop/SchemaFactory", "JwtModule.registerAsync with ConfigService", "PassportStrategy(Strategy) extension", "AuthGuard('jwt') wrapper guard"]
key_files:
  created:
    - backend/src/auth/schemas/user.schema.ts
    - backend/src/auth/dto/register.dto.ts
    - backend/src/auth/dto/login.dto.ts
    - backend/src/auth/auth.service.ts
    - backend/src/auth/auth.service.spec.ts
    - backend/src/auth/strategies/jwt.strategy.ts
    - backend/src/auth/guards/jwt-auth.guard.ts
    - backend/src/auth/auth.module.ts
  modified:
    - backend/package.json
    - backend/.env.example
decisions:
  - "D-01 enforced: User schema uses flat nullable fields (passwordHash, googleId, appleId) for multi-provider design"
  - "D-02 enforced: JWT lifespan hardcoded to 30d in JwtModule.registerAsync signOptions"
  - "D-03 enforced: getProfile() returns { id, email, name, createdAt } — never exposes passwordHash, googleId, appleId"
  - "D-04 enforced: RegisterDto uses @IsEmail + @MinLength(8), LoginDto uses @IsEmail + @IsString"
  - "secretOrKey cast to string in JwtStrategy to satisfy TypeScript strict null checks"
metrics:
  duration_minutes: 6
  tasks_completed: 2
  files_created: 8
  files_modified: 2
  completed_date: "2026-04-14"
---

# Phase 03 Plan 01: Auth Dependencies, User Schema, AuthService + Tests Summary

**One-liner:** JWT auth service with bcrypt cost-12 hashing, multi-provider User schema, and Passport JWT guard — all tested green with 9 unit tests.

## What Was Built

AuthModule business logic layer: User schema (multi-provider from day one per D-01), RegisterDto + LoginDto with class-validator decorators, AuthService with register/login/getProfile methods using async bcrypt, JwtStrategy extracting Bearer tokens, JwtAuthGuard extending AuthGuard('jwt'), and AuthModule wiring them together with JwtModule.registerAsync using 30-day expiry per D-02.

## Tasks Completed

| Task | Name | Commit | Key Files |
|------|------|--------|-----------|
| 1 | Install auth packages and create User schema + DTOs | a428f47 | package.json, user.schema.ts, register.dto.ts, login.dto.ts |
| 2 (RED) | Write failing unit tests | a93d8a8 | auth.service.spec.ts |
| 2 (GREEN) | Implement AuthService, JwtStrategy, JwtAuthGuard, AuthModule | a164dfa | auth.service.ts, jwt.strategy.ts, jwt-auth.guard.ts, auth.module.ts |

## Verification Results

- `npx tsc --noEmit` — zero TypeScript errors
- `npm test -- --testPathPattern=auth.service` — 9/9 tests pass
- `grep -c "bcrypt.hash" auth.service.ts` — returns 1 (async, not hashSync)
- `grep "unique: true" user.schema.ts` — email has unique constraint
- `grep "expiresIn" auth.module.ts` — contains '30d'

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed TypeScript type error in JwtStrategy secretOrKey**
- **Found during:** Task 2 GREEN phase — TypeScript compile check
- **Issue:** `config.get<string>('JWT_SECRET')` returns `string | undefined` but `StrategyOptions.secretOrKey` requires `string | Buffer`. TypeScript strict null check raised TS2345 error.
- **Fix:** Added `as string` cast: `config.get<string>('JWT_SECRET') as string`
- **Files modified:** `backend/src/auth/strategies/jwt.strategy.ts`
- **Commit:** a164dfa

## Known Stubs

None — all auth business logic is fully implemented. The `name` field on registration defaults to email prefix (e.g., `test@example.com` → `test`) per A2 from RESEARCH.md; this is intentional and documented for Phase 5 to add a name field to the registration form.

## Threat Surface Scan

All mitigations from the plan's threat model were implemented:

| Threat ID | Mitigation Applied |
|-----------|-------------------|
| T-03-01 | `bcrypt.hash(password, 12)` — passwords never stored raw; cost factor 12 verified by unit test |
| T-03-02 | JWT_SECRET stays in .env (not committed); .env.example has empty placeholder |
| T-03-03 | `bcrypt.compare()` used — constant-time comparison, no `===` on password/hash |
| T-03-04 | `@IsEmail()` on both DTOs; Mongoose parameterizes queries |
| T-03-05 | Global ValidationPipe `whitelist: true` + `forbidNonWhitelisted: true` already in main.ts |

## Self-Check: PASSED

Files created exist:
- backend/src/auth/schemas/user.schema.ts — FOUND
- backend/src/auth/dto/register.dto.ts — FOUND
- backend/src/auth/dto/login.dto.ts — FOUND
- backend/src/auth/auth.service.ts — FOUND
- backend/src/auth/auth.service.spec.ts — FOUND
- backend/src/auth/strategies/jwt.strategy.ts — FOUND
- backend/src/auth/guards/jwt-auth.guard.ts — FOUND
- backend/src/auth/auth.module.ts — FOUND

Commits exist:
- a428f47 — FOUND (Task 1: schema + DTOs + packages)
- a93d8a8 — FOUND (Task 2 RED: unit tests)
- a164dfa — FOUND (Task 2 GREEN: implementation)

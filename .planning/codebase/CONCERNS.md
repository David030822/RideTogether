# Codebase Concerns

**Analysis date:** 2026-06-12

Technical debt, known issues, and areas of concern in the RideTogether codebase.

## Tech Debt

**Oversized service class:**
- `backend/src/rides/rides.service.ts` (615 lines) — mixes ride CRUD, stats aggregation, buddy calculations, and feedback handling in one class. Candidate for splitting into `RidesService`, `StatsService`, and `FeedbackService`.

**Oversized mobile screens:**
- `mobile/app/(tabs)/index.tsx` (733 lines) — Discovery/home screen combines location resolution, ride loading, filtering, and rendering.
- `mobile/app/(tabs)/create.tsx` (773 lines) — Create Ride screen holds form state, map interaction, and validation inline.
- `mobile/app/(tabs)/profile.tsx` (722 lines) and `mobile/app/(tabs)/map.tsx` (635 lines) — same pattern.
- `mobile/components/ridetogether-ui.tsx` (1000 lines) — entire UI component library in a single file.

**Test coverage gap:**
- Only 5 test files (`backend/src/app.module.spec.ts`, `backend/src/auth/auth.controller.spec.ts`, `backend/src/auth/auth.service.spec.ts`, `backend/src/rides/schemas/ride.schema.spec.ts`, + e2e) covering 37+ backend source files.
- Zero tests for the mobile app.

## Known Bugs

**Race condition risk in Discovery screen:**
- `mobile/app/(tabs)/index.tsx` — uses `loadSeqRef` sequence numbers to guard async ride/location loads (`mobile/app/(tabs)/index.tsx:50`), but the sequence is incremented too late in the load flow, allowing stale responses to win under rapid filter/location changes.

**Email case sensitivity in password reset:**
- `backend/src/auth/auth.service.ts` — password reset lookup can fail to match users registered with mixed-case emails; email normalization is not applied consistently across register/login/reset paths.

## Security Considerations

**Raw SMTP socket for password reset email:**
- `backend/src/auth/auth.service.ts` — hand-rolled SMTP client with no TLS and no retry logic. Replace with a mail library (nodemailer) or transactional email API.

**Missing startup validation for Google OAuth config:**
- OAuth-related env vars are not validated at boot; misconfiguration surfaces only at first login attempt.

**No HTTPS enforcement:**
- Production API URL is not forced to HTTPS on the mobile client; tokens could transit plaintext if misconfigured.

**No rate limiting on auth endpoints:**
- `backend/src/auth/auth.controller.ts` — register, login, and password-reset endpoints (`request-password-reset.dto.ts`, `verify-password-reset.dto.ts`, `reset-password.dto.ts`) have no throttling, enabling brute-force and email-bombing.

## Performance Bottlenecks

**Buddy stats recomputed per profile fetch:**
- `backend/src/rides/rides.service.ts` — buddy/stat aggregations run on every profile request with no caching layer.

**Hardcoded 100-ride limit, no pagination:**
- Geospatial ride queries cap at 100 results with no cursor/pagination; large areas silently truncate.

**8MB JSON body limit for base64 bike images:**
- `backend/src/main.ts` — body parser limit raised to 8MB to accept base64-encoded bike photos inline. Should move to multipart upload or object storage.

## Fragile Areas

**Date filtering logic duplicated across screens:**
- Discovery (`mobile/app/(tabs)/index.tsx`), rides list (`mobile/app/(tabs)/rides.tsx`), and map (`mobile/app/(tabs)/map.tsx`) each implement their own date-window filtering; easy to drift.

**GeoJSON coordinate order:**
- `[longitude, latitude]` order in `backend/src/rides/schemas/ride.schema.ts` is protected only by comments — no runtime validation. A swapped pair passes silently and produces wrong radius results.

**Friendship state machine:**
- Friend request state lives on `backend/src/auth/schemas/user.schema.ts` and is mutated from `backend/src/auth/auth.service.ts` without transactions or concurrency protection; simultaneous accept/reject can corrupt state.

## Scaling Limits

- **MongoDB Atlas M0 with `maxPoolSize=5`** (`backend/src/app.module.ts`) — connection pool exhausts at roughly 10 concurrent users.
- **No pagination** anywhere ride lists are returned.
- **No rate limiting** on any endpoint.

*Acceptable for MVP/portfolio scope; revisit before any real-user deployment.*

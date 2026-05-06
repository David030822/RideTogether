---
phase: "01"
plan: "03"
subsystem: backend
tags: [mongoose, mongodb, geospatial, schema, 2dsphere]
dependency_graph:
  requires: [01-02]
  provides: [Ride model, 2dsphere index, RidesModule]
  affects: [backend/src/app.module.ts]
tech_stack:
  added: ["@nestjs/mongoose MongooseModule.forFeature", "GeoJSON Point sub-schema"]
  patterns: ["SchemaFactory.createForClass", "RideSchema.index post-factory", "definite assignment assertions for strict TS"]
key_files:
  created:
    - backend/src/rides/schemas/ride.schema.ts
    - backend/src/rides/rides.module.ts
  modified:
    - backend/src/app.module.ts
decisions:
  - "Used definite assignment assertions (!) on all Mongoose schema class properties to satisfy tsconfig strict: true"
  - "GeoPoint declared as a standalone class with @Prop decorators rather than inline object type — cleaner TypeScript typing and consistent with ARCHITECTURE.md example"
metrics:
  duration_minutes: 10
  completed_date: "2026-04-06"
  tasks_completed: 1
  files_changed: 3
---

# Phase 1 Plan 3: Ride Mongoose Schema + 2dsphere Index Summary

**One-liner:** Ride schema with GeoJSON Point location sub-class, 2dsphere index via `RideSchema.index()`, and RidesModule wired into AppModule for automatic Atlas index creation on startup.

## What Was Built

Created the `Ride` Mongoose schema with:

- `GeoPoint` sub-class with `type: 'Point'` enum and `coordinates: number[]` in `[longitude, latitude]` order (GeoJSON spec)
- `title`, `date`, `location` (required), `distanceKm` (optional), `creatorId` (ObjectId ref User), `participants` (ObjectId[] default [])
- `RideSchema.index({ location: '2dsphere' })` declared immediately after `SchemaFactory.createForClass(Ride)`
- `RidesModule` registering the model via `MongooseModule.forFeature`
- `RidesModule` imported in `AppModule` so Mongoose applies the index on first Atlas connection

## Decisions Made

| Decision | Rationale |
|----------|-----------|
| Definite assignment assertions (`!`) on all schema properties | `tsconfig strict: true` enforces `strictPropertyInitialization`; NestJS Mongoose schemas are populated by Mongoose at runtime, not constructors — `!` is the correct pattern |
| `GeoPoint` as a standalone class | Cleaner TypeScript typing; consistent with ARCHITECTURE.md reference example; `@Prop` decorators can be applied directly |
| `2dsphere` index via `RideSchema.index()` post-factory | Required by Mongoose/NestJS pattern — cannot be set on the `@Prop` decorator alone for compound/geospatial indexes |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed strict TypeScript property initialization errors**
- **Found during:** Task T-1 build verification
- **Issue:** `tsconfig strict: true` enables `strictPropertyInitialization` — all class properties without initializers caused TS2564 errors
- **Fix:** Added `!` (definite assignment assertion) to all required `@Prop` properties in both `GeoPoint` and `Ride` classes
- **Files modified:** `backend/src/rides/schemas/ride.schema.ts`
- **Commit:** 60d9ff4

## Commits

| Task | Name | Commit | Files |
|------|------|--------|-------|
| T-1 | Create Ride schema with GeoJSON Point location and 2dsphere index | 60d9ff4 | ride.schema.ts, rides.module.ts, app.module.ts |

## Known Stubs

None — this plan creates schema/module infrastructure only. No data flows or UI rendering involved.

## Threat Flags

None — no new network endpoints or auth paths introduced. Schema changes are internal to the MongoDB Atlas connection established in Plan 1.2.

## Self-Check: PASSED

- [x] `backend/src/rides/schemas/ride.schema.ts` exists
- [x] `backend/src/rides/rides.module.ts` exists
- [x] `RideSchema.index({ location: '2dsphere' })` present in schema
- [x] Coordinate order comment (`longitude FIRST`) present
- [x] `creatorId` typed as `Types.ObjectId` with `ref: 'User'`
- [x] `participants` array with `default: []`
- [x] `MongooseModule.forFeature` in rides.module.ts
- [x] `RidesModule` in AppModule imports
- [x] `npm run build` exits 0 with zero TypeScript errors
- [x] Commit 60d9ff4 exists: `git log --oneline | grep 60d9ff4`

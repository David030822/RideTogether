# Architecture

**Analysis date:** 2026-06-12

## Pattern Overview

Three-tier client–server architecture with two clients and a shared REST API:

```
React Native app (Expo)          Next.js landing page
  mobile/                          web/landing/
        \                              (static marketing, no API calls)
         \  REST over HTTPS (Axios)
          v
   NestJS backend (backend/)
          |
          v  Mongoose ODM
   MongoDB Atlas (2dsphere geospatial index)
```

- **Backend:** modular NestJS monolith — controller → service → Mongoose model per domain.
- **Mobile:** Expo Router file-based navigation, React Query for server state, Context for auth/theme.
- **No shared code** between `backend/`, `mobile/`, and `web/landing/` — three independent npm projects in one repo.

## Backend Layers

| Layer | Location | Role |
|-------|----------|------|
| Entry point | `backend/src/main.ts` | Bootstraps Nest app, global validation pipe, 8MB JSON body limit |
| Root module | `backend/src/app.module.ts` | Wires ConfigModule, MongooseModule (Atlas URI, `maxPoolSize`), feature modules |
| Controllers | `backend/src/*/*.controller.ts` | Route handlers, `@UseGuards(JwtAuthGuard)` at class level for protected domains |
| Services | `backend/src/*/*.service.ts` | Business logic, throw NestJS HTTP exceptions |
| Schemas | `backend/src/*/schemas/*.schema.ts` | Mongoose schema + `2dsphere` index on ride location |
| DTOs | `backend/src/*/dto/*.dto.ts` | `class-validator` request validation |

**Feature modules:**
- `AuthModule` (`backend/src/auth/`) — register/login, JWT issuance, Google OAuth (`google-auth-library`), password reset over raw SMTP, user profiles, friend requests. Largest module; owns `user.schema.ts`.
- `RidesModule` (`backend/src/rides/`) — ride CRUD, geospatial `$near` discovery, join/leave, completion, stats, buddy calculations, feedback. `rides.service.ts` (615 lines) is the heaviest service.
- `BikesModule` (`backend/src/bikes/`) — bike profiles with base64 image payloads.
- `HealthModule` (`backend/src/health/`) — health check endpoint for deployment probes.

**Auth flow:** Passport strategies in `backend/src/auth/strategies/`, guards in `backend/src/auth/guards/`. JWT payload carries `userId`; controllers read `req.user.userId`.

## Mobile Layers

| Layer | Location | Role |
|-------|----------|------|
| Entry | `expo-router/entry` via `mobile/package.json` `main` | Expo Router bootstraps from `mobile/app/` |
| Navigation | `mobile/app/_layout.tsx`, `(auth)/`, `(tabs)/` | Route groups: auth stack vs main tab bar |
| Screens | `mobile/app/**/*.tsx` | One file per screen (Discovery `(tabs)/index.tsx`, Map `(tabs)/map.tsx`, Create `(tabs)/create.tsx`, etc.) |
| API client | `mobile/src/api/client.ts` | Single Axios instance, `EXPO_PUBLIC_API_URL` base URL |
| API modules | `mobile/src/api/{rides,users,bikes,places}.ts` | Typed async wrappers per domain |
| State | `mobile/src/context/AuthContext.tsx`, `ThemeContext.tsx` | JWT in `expo-secure-store`, Axios interceptors registered in `SessionProvider` |
| Server cache | `@tanstack/react-query` | Query/mutation caching around API modules |
| UI kit | `mobile/components/ridetogether-ui.tsx` | Single-file design system (1000 lines) |
| Utils | `mobile/src/utils/dateFilters.ts`, `ride.ts` | Date-window filtering, ride helpers |

## Data Flow (primary path)

1. Screen calls API module function (e.g., `getNearbyRides()` in `mobile/src/api/rides.ts`) via React Query.
2. Axios interceptor (registered in `AuthContext.tsx`) attaches `Authorization: Bearer <JWT>` from SecureStore.
3. NestJS controller validates DTO, guard verifies JWT, service executes Mongoose query.
4. Geospatial discovery uses `$near` on `location` (GeoJSON Point, `[lng, lat]`, `2dsphere` index in `backend/src/rides/schemas/ride.schema.ts`), capped at 100 results.
5. Service returns plain objects (mapped via helpers like `toProfile`); JSON over HTTP back to React Query cache.

## Key Abstractions

- **GeoJSON Point** for all locations — coordinate order `[longitude, latitude]` enforced by convention only.
- **DTO validation** via global `ValidationPipe` — request shape errors rejected before controllers.
- **Design-decision comments** — `D-XX` numbered markers in backend code record rationale inline.
- **Per-domain API modules** on mobile — screens never import Axios directly.

## Entry Points

| App | Entry | Start command |
|-----|-------|---------------|
| Backend | `backend/src/main.ts` | `npm run start:dev` (in `backend/`) |
| Mobile | `mobile/app/_layout.tsx` (via expo-router) | `npx expo start` (in `mobile/`) |
| Landing | `web/landing/app/` (Next.js App Router) | `npm run dev` (in `web/landing/`) |
| Seed data | `backend/scripts/seed-dev-data.ts` | `npm run seed:dev` |

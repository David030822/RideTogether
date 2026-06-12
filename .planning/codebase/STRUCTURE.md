# Directory Structure

**Analysis date:** 2026-06-12

## Top Level

```
RideTogether/
├── backend/          # NestJS REST API (independent npm project)
├── mobile/           # React Native app via Expo (independent npm project)
├── web/landing/      # Next.js 16 marketing page (independent npm project)
├── docs/             # Project documentation & presentation
├── CLAUDE.md         # AI agent instructions
├── README.md
└── RELEASE_PLAN.md
```

Three separate `package.json` projects — no workspace/monorepo tooling. Install and run each from its own directory.

## Backend (`backend/`)

```
backend/
├── src/
│   ├── main.ts                  # bootstrap, validation pipe, body limit
│   ├── app.module.ts            # root module, Mongoose connection
│   ├── auth/
│   │   ├── auth.controller.ts   # /auth routes: register, login, profile, friends, password reset
│   │   ├── auth.service.ts      # auth logic, Google OAuth, SMTP email, friendships
│   │   ├── auth.module.ts
│   │   ├── dto/                 # register, login, reset-password, etc.
│   │   ├── guards/              # jwt-auth.guard.ts
│   │   ├── schemas/user.schema.ts
│   │   └── strategies/          # passport JWT/local strategies
│   ├── rides/
│   │   ├── rides.controller.ts  # /rides routes incl. nearby query
│   │   ├── rides.service.ts     # CRUD, geo queries, stats, buddies, feedback (615 lines)
│   │   ├── dto/                 # create-ride, update-ride, complete-ride, nearby-query
│   │   └── schemas/ride.schema.ts  # GeoJSON Point + 2dsphere index
│   ├── bikes/                   # bike profiles (controller/service/dto/schemas)
│   └── health/                  # health check endpoint
├── test/
│   ├── app.e2e-spec.ts
│   ├── auth.e2e-spec.ts
│   ├── jest-e2e.json            # e2e jest config
│   └── jest-e2e-setup.js
└── scripts/seed-dev-data.ts     # npm run seed:dev
```

## Mobile (`mobile/`)

```
mobile/
├── app/                         # Expo Router file-based routes
│   ├── _layout.tsx              # root layout, providers
│   ├── (auth)/                  # login.tsx, register.tsx, splash.tsx
│   ├── (tabs)/                  # main tab bar
│   │   ├── index.tsx            # Discovery/home (733 lines)
│   │   ├── rides.tsx            # ride list
│   │   ├── map.tsx              # map view (635 lines)
│   │   ├── create.tsx           # create ride (773 lines)
│   │   └── profile.tsx          # profile (722 lines)
│   ├── ride-detail.tsx, edit-ride.tsx, saved-rides.tsx
│   ├── bikes.tsx, bike-detail.tsx, bike-new.tsx
│   ├── buddies.tsx, buddy-profile.tsx, friends.tsx
│   └── profile-detail.tsx, change-password.tsx
├── components/
│   ├── ridetogether-ui.tsx      # design system, single file (1000 lines)
│   └── ui/                      # icon-symbol, collapsible, etc.
├── src/
│   ├── api/                     # client.ts (Axios) + rides/users/bikes/places modules
│   ├── context/                 # AuthContext.tsx, ThemeContext.tsx
│   ├── types/                   # index.ts, ride.ts
│   └── utils/                   # dateFilters.ts, ride.ts
├── constants/                   # theme/colors
├── hooks/                       # custom hooks
└── assets/images/
```

## Web (`web/landing/`)

Next.js 16 App Router + Tailwind CSS 4. Static marketing page — `app/`, `components/`, `public/`. No backend integration.

## Naming Conventions

| Thing | Convention | Example |
|-------|-----------|---------|
| Backend files | `kebab-case` with role suffix | `rides.service.ts`, `jwt-auth.guard.ts` |
| Backend DTOs | `<verb>-<noun>.dto.ts` | `create-ride.dto.ts` |
| Backend tests | co-located `.spec.ts`; e2e `.e2e-spec.ts` in `backend/test/` | `auth.service.spec.ts` |
| Mobile screens | `kebab-case.tsx` in `mobile/app/` | `ride-detail.tsx` |
| Mobile route groups | parenthesized | `(auth)`, `(tabs)` |
| Mobile components | `PascalCase` exports, kebab-case files | `ridetogether-ui.tsx` |
| Contexts | `PascalCase.tsx` | `AuthContext.tsx` |
| Classes/interfaces | `PascalCase` | `RidesService`, `CreateRideDto` |

## Where Things Go

- **New API endpoint:** controller + service method in the matching `backend/src/<domain>/`, DTO in its `dto/`, schema change in `schemas/`.
- **New mobile screen:** file in `mobile/app/` (or route group), API wrapper in `mobile/src/api/<domain>.ts`, shared types in `mobile/src/types/`.
- **New shared UI component:** add to `mobile/components/ridetogether-ui.tsx` (current pattern — consider splitting).
- **Seed/demo data:** `backend/scripts/seed-dev-data.ts`.

# Technology Stack

**Analysis Date:** 2026-06-12

## Languages

**Primary:**
- TypeScript 5.8.3 - All source code (backend, mobile, web)
- JavaScript (build/config) - Package management and configuration

**Secondary:**
- JSON - Configuration and data files (Mongoose schemas, Google Services config)

## Runtime

**Environment:**
- Node.js (version not pinned, inferred from package manager setup)

**Package Manager:**
- npm (monorepo with three workspaces: `/backend`, `/mobile`, `/web/landing`)
- Lockfile: `package-lock.json` present

## Frameworks

**Backend:**
- NestJS 10.4.22 - REST API framework, dependency injection, module system
  - @nestjs/common 10.4.22
  - @nestjs/core 10.4.22
  - @nestjs/platform-express 10.4.22 - HTTP transport layer

**Frontend (Mobile):**
- React Native 0.81.5 - Mobile app framework
- Expo ~54.0.33 - Build tooling and managed development
- Expo Router ~6.0.23 - File-based routing
- React 19.1.0 - UI framework (via React Native)

**Frontend (Web):**
- Next.js 16.2.6 - Landing page framework
- React 19.2.4
- TailwindCSS 4 - Styling

**Testing:**
- Jest 29.7.0 - Backend test runner
  - ts-jest 29.4.9 - TypeScript transpiler for Jest
  - supertest 7.0.0 - HTTP assertion library
  - @nestjs/testing 10.4.22 - NestJS test utilities

## Key Dependencies

**Critical (Backend):**
- mongoose 9.4.1 - MongoDB ODM
- @nestjs/mongoose 11.0.4 - Mongoose integration for NestJS
- mongodb 7.2.0 - MongoDB driver

**Authentication:**
- @nestjs/jwt 11.0.2 - JWT token management
- @nestjs/passport 11.0.5 - Passport.js integration
- passport 0.7.0 - Authentication middleware
- passport-jwt 4.0.1 - JWT strategy
- passport-local 1.0.0 - Local email/password strategy
- bcrypt 6.0.0 - Password hashing (12 salt rounds)
- google-auth-library 9.15.0 - Google OAuth2 token verification

**Data Validation:**
- class-validator 0.15.1 - NestJS DTO validation decorators
- class-transformer 0.5.1 - DTO serialization
- zod 4.3.6 - Schema validation (mobile)

**Mobile-Specific:**
- @tanstack/react-query 5.96.2 - Server state management (caching, sync)
- axios 1.14.0 - HTTP client
- react-hook-form 7.72.1 - Form state management
- react-native-maps 1.20.1 - Google Maps integration
- @hookform/resolvers 5.2.2 - Form validation bridge
- @react-native-community/datetimepicker 8.4.4 - Date/time picker
- jwt-decode 4.0.0 - JWT parsing
- Expo Location (~19.0.8), Expo Crypto (~15.0.8), Expo Secure Store (~15.0.8) - Native capabilities

**Utilities:**
- date-fns 4.1.0 - Date manipulation (mobile)
- reflect-metadata 0.2.2 - Decorator metadata support (NestJS)
- rxjs 7.8.2 - Reactive streams (NestJS)

## Configuration

**Environment:**
- Loaded via @nestjs/config (NestJS global module)
- .env file location: `backend/.env` (see `.env.example` for required vars)
- Mobile: `EXPO_PUBLIC_API_URL` for backend API endpoint

**Build:**
- TypeScript compilation: tsc via nest build
- Backend output: `dist/` (outDir in `backend/tsconfig.json`)
- Jest config: embedded in `backend/package.json` (rootDir: `src`, test regex: `*.spec.ts`)
- Prettier: `backend/.prettierrc` (singleQuote: true, trailingComma: all)
- ESLint: `backend/.eslintrc.js` - Backend rules
- Expo Config: `app.json` - Mobile build manifest (if present)

## Platform Requirements

**Development:**
- Node.js (LTS recommended, no pinned version in repo)
- npm
- MongoDB Atlas account with connection string
- Google OAuth2 credentials (Client ID for token verification)
- Optional: Expo CLI for mobile dev (`npx expo`)

**Production:**
- Node.js runtime (containerized or hosted service)
- MongoDB Atlas (free tier M0 tested with 5 max pool size)
- Railway or Render hosting (per CLAUDE.md)

## Data Persistence

**Primary Database:**
- MongoDB Atlas - Cloud database, geospatial queries via `2dsphere` index
  - URI: Environment variable `MONGODB_URI`
  - Mongoose Version: 9.4.1
  - Schemas: User, Ride (with GeoJSON Point location), Bike
  - Connection pool: 5 max connections (Atlas M0 safe limit)

**Location Indexing:**
- 2dsphere geospatial index on `Ride.location` field
- Supports `$near` and `$geoWithin` queries for radius-based ride discovery

## Logging & Observability

**Logging:**
- Built-in NestJS Logger (console output)
- Request logging: Duration and HTTP status tracked in main.ts (`backend/src/main.ts`)
- MongoDB connection events logged via Mongoose hooks
- No external error tracking configured (none detected in dependencies)

---

*Stack analysis: 2026-06-12*

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

RideTogether is a cycling social app that lets cyclists create, discover, and join nearby rides. This is a portfolio/academic project targeting a clean MVP over feature breadth.

**Stack:**
- **Frontend:** React Native (with optional Expo)
- **Backend:** NestJS (Node.js, TypeScript)
- **Database:** MongoDB Atlas with geospatial indexing (`2dsphere`)
- **Auth:** JWT-based
- **Maps:** Google Maps API
- **Deployment:** Railway or Render (backend), MongoDB Atlas free tier

## Architecture

```
React Native App
      ↓ REST API
   NestJS Backend
      ↓
 MongoDB Atlas
```

**Backend modules (NestJS):**
- `AuthModule` — JWT registration/login, guards for protected routes
- `UserModule` — user profile management
- `RideModule` — ride CRUD + geospatial radius queries (`$near` / `$geoWithin`)

**Key data shapes:**
```ts
User { _id, email, password (hashed), name }
Ride { _id, title, date, location: GeoJSON Point, creatorId, participants[] }
```

The `location` field uses GeoJSON `{ type: "Point", coordinates: [longitude, latitude] }` and requires a `2dsphere` index for radius queries.

## Commands

> **Note:** This project is in the setup phase. Commands below are the expected conventions once initialized — update this file when Phase 1 scaffolding is complete.

**Backend (NestJS — expected in `/backend` or root):**
```bash
npm run start:dev       # development with watch
npm run build           # compile TypeScript
npm run test            # run all tests
npm run test:e2e        # end-to-end tests
npm run lint            # ESLint
```

**Frontend (React Native — expected in `/mobile`):**
```bash
npx expo start          # start Expo dev server (if using Expo)
npm run android         # run on Android emulator
npm run ios             # run on iOS simulator
npm run test            # Jest tests
```

## Development Phases

1. **Setup & Foundation** — NestJS scaffold, MongoDB connection, RN project init
2. **Backend Core** — Auth (JWT), Ride CRUD, radius filter endpoint
3. **Mobile Integration** — Login/Register screens, Ride list, API wiring
4. **Core User Flow** — Create Ride screen, Join Ride, map integration
5. **UX & Polish** — UI consistency, loading/empty states, profile screen
6. **Deployment** — Railway/Render deploy, env vars, APK build
7. **Demo** — Seed data, demo scenarios

## Environment Variables

Backend requires (via `.env`):
- `MONGODB_URI` — MongoDB Atlas connection string
- `JWT_SECRET` — secret for signing tokens

## Guiding Principles

- Minimal scope — prioritize working features over ideas
- Avoid overengineering — this is a focused MVP
- Free/low-cost infrastructure only

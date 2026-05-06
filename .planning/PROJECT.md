# RideTogether

## Current Milestone: v1.1 Authentication and Social Login

**Goal:** Implement full-stack authentication so users can register, sign in (email/password, Google, Apple), and stay logged in across app restarts.

**Target features:**
- Email/password registration and login (backend endpoints + mobile screens)
- Google Sign-In OAuth (mobile gets token → backend verifies → issues JWT)
- Apple Sign-In OAuth (iOS)
- JWT session persists across app restarts
- Logout
- Auth-aware navigation guard (root index.tsx redirect based on session)

## What This Is

RideTogether is a mobile app for cyclists to create, discover, and join nearby rides. Users see rides on a map and list view filtered by radius, then join with a tap. Built as a full-stack academic submission and portfolio piece targeting a clean, working MVP over feature breadth.

## Core Value

A cyclist can open the app, see rides happening nearby on a map, and join one — in under a minute.

## Requirements

### Validated

- ✓ NestJS + MongoDB Atlas connected with geospatial schema in place — v1.0 (INFRA-02, INFRA-03; code-level; live Atlas verification pending developer setup)
- ✓ User can register and log in with email/password — Phase 3 (AUTH-01, AUTH-02; unit-tested; live e2e pending Atlas credential reset)

### Active

- [ ] User can register and log in with email/password
- [ ] User can sign in with Google (OAuth)
- [ ] User can sign in with Apple (OAuth, iOS)
- [ ] JWT session persists across app restarts
- [ ] User can create a ride (title, date/time, location, distance)
- [ ] User can browse nearby rides on a map view with pins
- [ ] User can browse nearby rides as a scrollable list below the map
- [ ] User can filter rides by radius (25 / 50 / 100 km)
- [ ] User can view ride detail (title, date, creator, participants)
- [ ] User can join and leave a ride
- [ ] User can view their own profile (name, provider, rides created)
- [ ] User can log out
- [ ] Backend deployed and publicly accessible
- [ ] Android APK builds and installs successfully

### Out of Scope

- Push notifications — high complexity, not needed for demo or grading
- Ride chat / messaging — deferred to future version
- Route planning / GPX tracks — out of MVP scope per project brief
- Strava integration — third-party complexity, not core value
- iOS App Store / TestFlight distribution — APK sideload sufficient for submission
- Advanced profile editing (avatar, bio) — not core to the ride-discovery use case
- Web dashboard / admin panel — mobile-first product

## Context

- Academic submission with a demo component — the demo scenario (login → see map → join ride) must be bulletproof
- 6-week timeline, part-time effort — scope is intentionally minimal
- Free/low-cost infrastructure required (MongoDB Atlas free tier, Railway or Fly.io)
- Ride discovery uses MongoDB `2dsphere` index with `$near` geospatial queries
- Social auth: mobile client gets OAuth token, backend verifies and issues local JWT (no OAuth callback server needed)
- Android APK built via Expo EAS, distributed by sideload for demo
- **v1.0 shipped:** NestJS backend + Expo mobile scaffold complete; ~26,700 LOC TypeScript/TSX across 84 files

## Constraints

- **Tech Stack**: React Native (Expo) + NestJS + MongoDB Atlas — already decided, not negotiable
- **Timeline**: 6 weeks from start to demo — see RELEASE_PLAN.md for breakdown
- **Budget**: Free/low-cost only — MongoDB Atlas M0, Railway hobby or Fly.io free tier
- **Auth**: Google Sign-In + Apple Sign-In + email/password — all three required
- **Deployment**: Android APK sideload — no app store submission for MVP

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Map + list for ride discovery | More visual, better for demo; user confirmed over list-only | — Pending (Phase 3) |
| OAuth token verified on backend (not Firebase Auth) | Avoids Firebase dependency, keeps backend self-contained | — Pending (Phase 2) |
| EAS build for APK | Expo-managed cloud build, no local Android toolchain needed | ✓ Good — eas.json configured with 3 profiles |
| Railway over Render for hosting | Render free tier spins down (bad for live demo); Railway stays live | — Pending (Phase 7) |
| MongooseModule.forRootAsync over forRoot | Required to inject ConfigService at runtime | ✓ Good — clean DI pattern established |
| maxPoolSize: 5 for Atlas M0 | Atlas M0 allows 500 connections; 5/instance prevents exhaustion | ✓ Good |
| Health endpoint unauthenticated | Low risk (returns only 'connected'/'disconnected'); doubles as Railway deploy check | ✓ Good |
| Definite assignment assertions (!) on schema props | strict TS + Mongoose runtime population pattern | ✓ Good — avoids spurious TS errors |
| GeoPoint as standalone class with @Prop decorators | Cleaner TS typing vs inline object | ✓ Good |
| Token interceptors deferred to Phase 2 | Requires expo-secure-store + AuthContext not yet built | ✓ Good — stub with comment is correct pattern |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-05-04 — Phase 3 complete (backend auth email/password)*

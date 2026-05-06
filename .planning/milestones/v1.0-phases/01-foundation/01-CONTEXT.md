# Phase 1: Foundation - Context

**Gathered:** 2026-04-06
**Status:** Ready for planning

<domain>
## Phase Boundary

The full project skeleton exists — NestJS API connected to MongoDB Atlas, Expo app configured with EAS, monorepo structure in place, and all base dependencies installed on both sides. No feature logic. No auth. No ride endpoints. Just a running backend that connects to the database, a running Expo app, and EAS configured for both a dev client and a demo APK.

</domain>

<decisions>
## Implementation Decisions

### Monorepo Structure
- **D-01:** Simple two-directory layout — `/backend` and `/mobile` at repo root. No root `package.json`, no npm workspaces. Each directory is fully self-contained with its own `npm install`.

### Mobile Navigation Library
- **D-02:** Expo Router (file-based routing). Screen structure under `mobile/app/`:
  - `(auth)/login.tsx`, `(auth)/register.tsx`
  - `(tabs)/index.tsx` (discovery), `(tabs)/profile.tsx`
  - `_layout.tsx` (root layout)

### EAS Build Profiles
- **D-03:** Configure both profiles in `eas.json`:
  - `development` — `developmentClient: true`, internal distribution, APK output. Used for testing native modules (react-native-maps, Google Sign-In) on a real device.
  - `preview` — internal distribution, APK output. The sideloadable demo APK.

### Health Check Endpoint
- **D-04:** Implement `GET /health` on the NestJS backend returning `{ status: 'ok', db: 'connected', timestamp: '...' }`. This confirms MongoDB connectivity during local dev and doubles as a Railway deployment health check in Phase 7.

### Claude's Discretion
- TypeScript strictness configuration (strict mode on for both backend and mobile)
- NestJS global `ValidationPipe` setup (add it — it's needed by Phase 2 anyway)
- Exact Mongoose connection options
- `.env.example` key names (follow conventions from research)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Technology versions and package choices
- `.planning/research/STACK.md` — All package versions (Expo SDK, NestJS, Mongoose, EAS CLI, etc.), maps library decision (react-native-maps), nav library rationale

### Architecture and folder layout
- `.planning/research/ARCHITECTURE.md` — NestJS module structure, recommended folder layout for `backend/src/`, module dependency graph

### Gotchas to avoid during scaffolding
- `.planning/research/PITFALLS.md` — Critical issues: react-native-maps requires dev build (not Expo Go), Google SHA-1 fingerprint requirements, Apple Sign-In email-only-once behavior (relevant to schema design even in Phase 1)

### Requirements coverage
- `.planning/REQUIREMENTS.md` §Backend & Infrastructure — INFRA-02 (MongoDB Atlas persistence), INFRA-03 (2dsphere index)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- None yet — this is the foundation phase. All assets created here will be reused by subsequent phases.

### Established Patterns
- None yet — patterns established in this phase become the conventions for all downstream phases.

### Integration Points
- MongoDB Atlas M0 cluster — connection string via `MONGODB_URI` env var
- EAS account — `eas.json` links to Expo project via `projectId`
- Google Maps API key — required in `app.json` config plugin for `react-native-maps` at build time (even in Phase 1 scaffold, the key slot must exist)

</code_context>

<specifics>
## Specific Ideas

- Expo Router file structure confirmed: `(auth)/` group and `(tabs)/` group under `mobile/app/`
- EAS `development` profile uses `developmentClient: true` so native modules work during dev
- Health endpoint should include timestamp to confirm liveness (not just a static response)

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 01-foundation*
*Context gathered: 2026-04-06*

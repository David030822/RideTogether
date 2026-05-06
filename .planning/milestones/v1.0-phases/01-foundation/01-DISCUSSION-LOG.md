# Phase 1: Foundation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions captured in CONTEXT.md — this log preserves the discussion.

**Date:** 2026-04-06
**Phase:** 01-foundation
**Mode:** discuss
**Areas discussed:** Navigation library, EAS build profiles, Monorepo root setup, Health check endpoint

## Gray Areas Presented

| Area | Selected for discussion |
|------|------------------------|
| Navigation library | Yes |
| EAS build profiles | Yes |
| Monorepo root setup | Yes |
| Health check endpoint | Yes |

## Decisions Made

### Navigation Library
- **Options presented:** Expo Router (recommended), React Navigation
- **Decision:** Expo Router
- **Rationale:** File-based routing, less boilerplate, recommended for new Expo SDK 52 projects. Auth group `(auth)/` and tabs group `(tabs)/` structure confirmed.

### EAS Build Profiles
- **Options presented:** preview + development (recommended), preview only
- **Decision:** Both `development` and `preview` profiles
- **Rationale:** react-native-maps and Google Sign-In won't work in Expo Go — a development client is needed to test native modules on a real device during Phase 2+ development.

### Monorepo Root Setup
- **Options presented:** Simple two-dir (recommended), npm workspaces
- **Decision:** Simple two-directory layout, no root package.json
- **Rationale:** 6-week project with two well-isolated halves — workspace tooling adds overhead without meaningful benefit here.

### Health Check Endpoint
- **Options presented:** GET /health endpoint (recommended), startup log only
- **Decision:** GET /health endpoint returning `{ status: 'ok', db: 'connected', timestamp }`
- **Rationale:** Confirms MongoDB connectivity during dev and doubles as Railway deployment health check in Phase 7.

## Corrections Made

No corrections — all recommended options were confirmed.

## Auto-Resolved

None.

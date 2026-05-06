---
phase: 01-foundation
plan: "04"
subsystem: infra
tags: [expo, eas, android, build, react-native]

# Dependency graph
requires:
  - phase: 01-foundation plan 01
    provides: mobile/app.json with android.package and scheme already set from Plan 1.1

provides:
  - mobile/eas.json with development (dev client APK), preview (sideload APK), and production (AAB) EAS build profiles
  - mobile/EAS_SETUP.md with developer setup instructions for eas login and eas init

affects:
  - 07-deployment (uses eas build --platform android --profile preview for grading APK)
  - 02-auth (EAS credentials keystore SHA-1 needed for Google OAuth registration)

# Tech tracking
tech-stack:
  added: [eas-cli >= 10.0.0]
  patterns:
    - EAS internal distribution for both development and preview profiles
    - development profile uses developmentClient:true for native module testing (react-native-maps)
    - preview profile is sideloadable APK without dev client overhead for demo/grading

key-files:
  created:
    - mobile/eas.json
    - mobile/EAS_SETUP.md
  modified: []

key-decisions:
  - "eas.json committed to repo — EAS Build requires it at Expo project root; not gitignored"
  - "android.package com.ridetogether.app locked before first build — cannot change after"
  - "preview profile uses buildType:apk (not app-bundle) for sideload distribution"
  - "projectId not added to app.json — requires eas init with active developer account (documented in EAS_SETUP.md)"

patterns-established:
  - "EAS profile naming: development=dev client, preview=sideload demo, production=app store placeholder"

requirements-completed: [INFRA-03]

# Metrics
duration: 10min
completed: 2026-04-06
---

# Phase 1 Plan 4: EAS Build Configuration Summary

**EAS build configured with development (dev client APK), preview (sideloadable demo APK), and production (AAB) profiles; app.json android.package and scheme verified correct from Plan 1.1**

## Performance

- **Duration:** 10 min
- **Started:** 2026-04-06T20:03:00Z
- **Completed:** 2026-04-06T20:13:27Z
- **Tasks:** 1
- **Files modified:** 2

## Accomplishments
- Created `mobile/eas.json` with three EAS build profiles matching D-03 spec
- Verified `mobile/app.json` already had `android.package: "com.ridetogether.app"` and `scheme: "ridetogether"` from Plan 1.1 — no changes needed
- Created `mobile/EAS_SETUP.md` documenting eas login, eas init, and build commands for developer onboarding

## Task Commits

Each task was committed atomically:

1. **Task T-1: Create eas.json with development and preview profiles per D-03** - `c296f78` (feat)

## Files Created/Modified
- `mobile/eas.json` - EAS build profiles: development (developmentClient:true, APK, internal), preview (APK, internal), production (AAB)
- `mobile/EAS_SETUP.md` - Developer instructions for eas login, eas init, build commands, and keystore SHA-1 note for Google OAuth

## Decisions Made
- `projectId` not added to `app.json` — this requires the developer to run `eas init` while logged in to their EAS account. Documented in `EAS_SETUP.md` rather than creating a placeholder.
- `production` profile included as an AAB placeholder for future App Store submission even though MVP only requires APK sideload.

## Deviations from Plan

None - plan executed exactly as written. `app.json` already had all required fields from Plan 1.1.

## Issues Encountered

None.

## User Setup Required

Before running EAS builds, the developer must:
1. `npm install -g eas-cli`
2. `eas login` (EAS account required)
3. `cd mobile && eas init` (generates projectId and adds to app.json — commit the result)

See `mobile/EAS_SETUP.md` for full instructions and keystore SHA-1 steps needed for Phase 2 Google OAuth.

## Next Phase Readiness
- EAS build configuration committed — `eas build --platform android --profile preview` will work once developer runs `eas init`
- `android.package` locked at `com.ridetogether.app` — do not change after first build
- Phase 2 auth needs EAS keystore SHA-1 registered in Google Cloud Console OAuth client

## Self-Check: PASSED

All files confirmed present and commit c296f78 verified in git log.

---
*Phase: 01-foundation*
*Completed: 2026-04-06*

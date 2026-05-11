---
phase: 06-google-sign-in-full-stack
plan: 03
subsystem: auth
tags: [google-signin, oauth, eas, deferred]

requires:
  - phase: 06-02
    provides: Mobile UI handlers for Google Sign-In button
provides:
  - Partial Google Cloud OAuth client provisioning (Web + iOS + Android)
  - Firebase project ridetogether-495711 linked
  - google-services.json (correct Firebase format)
  - GoogleService-Info.plist
  - 06-GOOGLE-CLOUD-CHECKLIST.md (operator reference)
affects: []

tech-stack:
  added: []
  patterns: []

key-files:
  created:
    - .planning/phases/06-google-sign-in-full-stack/06-GOOGLE-CLOUD-CHECKLIST.md
  modified: []

key-decisions:
  - "Deferred Google Sign-In from v1.1 MVP scope. Email/password login (Phase 03) covers MVP auth."
  - "Removed @react-native-google-signin/google-signin native plugin to restore Expo Go workflow."
  - "Removed expo-dev-client. Project reverted to managed Expo workflow."
  - "google-services.json + GoogleService-Info.plist kept on disk for future resumption."

patterns-established: []

requirements-completed: []

duration: deferred
completed: 2026-05-11
---

# Phase 06 Plan 03: Google Sign-In Native Config — DEFERRED

**Phase deferred from v1.1 MVP. Native infrastructure partially provisioned; integration parked.**

## Status: DEFERRED

User decision (2026-05-11): cut Google Sign-In from MVP scope. Reasons:
- Operator hit Google Cloud SHA-1 / DEVELOPER_ERROR friction (Task 6).
- Adding `@react-native-google-signin/google-signin` + `expo-dev-client` broke Expo Go QR-scan workflow on iOS, blocking other day-to-day work.
- Email/password login (Phase 03) covers MVP auth requirement. Social login is non-blocking.

## What Was Completed Before Deferral

Commits already in main history (kept; not reverted):

- `a7b2e96` — Wired Google Sign-In native config and infrastructure
  - Added google-services.json (Android) and GoogleService-Info.plist (iOS)
  - Updated mobile/app.json: googleServicesFile + @react-native-google-signin/google-signin plugin
  - Added GoogleSignin.configure() at module scope in app/_layout.tsx
  - Set GOOGLE_CLIENT_ID in backend/.env
  - Added 06-GOOGLE-CLOUD-CHECKLIST.md
- `edabe68` — Replaced google-services files with correct Firebase format (project ridetogether-495711)

## What Was Rolled Back at Deferral

To restore Expo Go workflow and unblock Maps work:

- Removed `GoogleSignin` import + `GoogleSignin.configure()` from `mobile/app/_layout.tsx`
- Removed `@react-native-google-signin/google-signin` plugin from `mobile/app.json`
- Removed `googleServicesFile` references from `mobile/app.json` (Android + iOS)
- Removed `@react-native-google-signin/google-signin` dep from `mobile/package.json`
- Removed `expo-dev-client` dep from `mobile/package.json`
- Ran `npm install` to regenerate lockfile

Files retained on disk (gitignored / present but not wired):
- `mobile/google-services.json`
- `mobile/GoogleService-Info.plist`
- `backend/.env` `GOOGLE_CLIENT_ID` entry
- Stub `handleGoogleSignIn` handlers + buttons in login.tsx / register.tsx (no-op; no native import)

## Open Items (when resuming)

1. Resolve SHA-1 registration for EAS keystore in Android OAuth client (Task 1 incomplete).
2. Reinstall `@react-native-google-signin/google-signin` + `expo-dev-client`.
3. Re-add plugin entry + googleServicesFile to app.json.
4. Re-add `GoogleSignin.configure()` to `_layout.tsx` with stored Web + iOS client IDs.
5. Wire `handleGoogleSignIn` handlers to actually call `GoogleSignin.signIn()` + POST to `/auth/google`.
6. Switch dev workflow from Expo Go to EAS dev build (`eas build --profile development`).
7. Complete Task 6 UAT on physical Android device.

## Plan 04 Status

`06-04-PLAN.md` (UAT for Google Sign-In) — also deferred. Not executed.

## Phase 06 Status

DEFERRED. Marked accordingly in `ROADMAP.md` and `STATE.md`.

---
*Phase: 06-google-sign-in-full-stack*
*Deferred: 2026-05-11*

# EAS Setup Steps (required before first build)

1. Install EAS CLI: `npm install -g eas-cli`
2. Log in: `eas login`
3. Initialize project (links to EAS account): `eas init` (run from mobile/)
   - This adds `extra.eas.projectId` to app.json — commit the result
4. Verify: `eas build:inspect --platform android --profile preview`

## Build Commands
- Dev client (for native module testing): `eas build --platform android --profile development`
- Preview APK (demo/grading): `eas build --platform android --profile preview`

## Notes
- First build takes ~10 min; subsequent builds are faster (EAS caches dependencies)
- EAS free tier: ~25 builds/month — sufficient for a 6-week project
- After first build, run `eas credentials` to see the Android keystore SHA-1
  → Add the SHA-1 to Google Cloud Console OAuth client (required for Google Sign-In in Phase 2)

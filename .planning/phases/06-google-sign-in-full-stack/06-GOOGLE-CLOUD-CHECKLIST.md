# Google Cloud Console Setup Checklist — Phase 06

Package name / Bundle ID: `com.ridetogether.app`

## OAuth Client IDs Created

| Type | Purpose |
|------|---------|
| Android | Native Android sign-in; reads SHA-1 + package from google-services.json |
| iOS | Native iOS sign-in; reads bundle ID from GoogleService-Info.plist |
| Web application | Backend audience (`GOOGLE_CLIENT_ID`) + mobile `webClientId` |

Web client ID is used in TWO places:
- `backend/.env` → `GOOGLE_CLIENT_ID` (audience for verifyIdToken)
- `mobile/app/_layout.tsx` → `GoogleSignin.configure({ webClientId })`

## SHA-1 Fingerprints (Android client must have all 3)

### 1. Local debug keystore
```
keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android -keypass android | grep "SHA1:"
```

### 2. EAS managed keystore (run from /mobile)
```
eas credentials
```
Select: Android → build profile (development / preview / production) → Keystore: View → copy SHA-1 Fingerprint.
Repeat for each profile installed on a real device.

### 3. Expo Go SHA-1
Public fingerprint published by Expo. See current Expo docs for `react-native-google-signin` setup. Register even if using EAS dev build only — cheap insurance.

## Downloaded Asset Files

| File | Location | Source |
|------|---------|--------|
| google-services.json | `/mobile/google-services.json` | Google Cloud Console → Android client → DOWNLOAD JSON |
| GoogleService-Info.plist | `/mobile/GoogleService-Info.plist` | Google Cloud Console → iOS client → DOWNLOAD PLIST |

Both files are gitignored (secret). Never commit them.

## When to Re-Run This Checklist

- EAS keystore rotates (new SHA-1 must be registered on the Android OAuth client)
- Adding a new Android signing profile (new SHA-1)
- Migrating to a different Google Cloud project
- Bundle ID or package name changes

## Verification

After setup, an EAS dev build tapping the GoogleSigninButton should NOT produce error code 10 (`DEVELOPER_ERROR`). Code 10 means SHA-1 mismatch or missing package name — re-check the Android client's registered fingerprints.

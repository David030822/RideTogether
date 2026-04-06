# RideTogether — 6-Week Release Plan

Full plan from zero to shipped product, including environment setup, feature development, testing, deployment, and presentation. Manual steps are clearly marked **[MANUAL]**.

---

## Hosting Decision (Resolve Before Week 6)

| Platform | Free Tier | Notes |
|----------|-----------|-------|
| **Railway** | $5 credit trial, then ~$5/mo hobby | Git push deploy, no cold starts, easiest DX |
| **Render** | Free tier exists | Spins down after 15 min inactivity (bad for demo) |
| **Fly.io** | Generous free tier | More config, but no cold starts on free |

**Recommendation:** Railway for demo reliability (no spin-down). Decide by end of Week 4 so Week 6 deployment isn't blocked. Free tier on Render is risky for a live demo.

---

## Auth Strategy

Social login is handled on the **mobile client** using Expo's auth libraries, then the backend receives and verifies the OAuth token / ID token.

- **Google Sign-In:** `@react-native-google-signin/google-signin` (or `expo-auth-session` with Google provider)
- **Apple Sign-In:** `@invertase/react-native-apple-authentication` (requires Apple Developer account)
- **Backend:** Validates the ID token via Google's token info endpoint / Apple's public keys, then issues a local JWT

This avoids running a full OAuth callback server and works well for mobile apps.

---

## Week 1 — Environment Setup & Project Scaffolding

**Goal:** Both projects run locally and talk to each other. No features yet.

### Day 1 — Machine Setup (3–4 h)

**[MANUAL]** Install and verify the following tools:

```bash
# Node.js (LTS, v20+)
node -v   # target: v20.x

# Package manager
npm -v

# NestJS CLI
npm install -g @nestjs/cli

# Expo CLI
npm install -g expo-cli
# or: npm install -g eas-cli  (for builds later)

# Android Studio (for Android emulator)
# → Download from developer.android.com/studio
# → Install Android SDK, set ANDROID_HOME env var
# → Create an AVD (emulator device) via AVD Manager

# Xcode (macOS only, for iOS simulator)
# → Install from Mac App Store
# → xcode-select --install

# MongoDB Compass (GUI for local DB inspection)
# → Download from mongodb.com/products/compass
```

**[MANUAL]** Verify emulator works:
```bash
emulator -list-avds          # should list your AVD
emulator @<avd-name>         # boots emulator
```

**[MANUAL]** Create a MongoDB Atlas account at cloud.mongodb.com if you don't have one.

---

### Day 2 — Initialize Backend (2–3 h)

```bash
# Scaffold NestJS project
nest new backend
cd backend

# Install core dependencies
npm install @nestjs/mongoose mongoose
npm install @nestjs/passport passport passport-local passport-jwt
npm install @nestjs/jwt
npm install bcrypt
npm install @nestjs/config
npm install class-validator class-transformer

# Dev dependencies
npm install -D @types/passport-local @types/passport-jwt @types/bcrypt
```

Create folder structure:
```
backend/
  src/
    auth/
    users/
    rides/
    app.module.ts
    main.ts
  .env
  .env.example
```

Set up `.env`:
```
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/ridetogether
JWT_SECRET=change-this-to-a-long-random-string
PORT=3000
```

Verify backend boots:
```bash
npm run start:dev   # should see "Application is running on port 3000"
```

---

### Day 3 — MongoDB Atlas Setup (1–2 h)

**[MANUAL]** In MongoDB Atlas:
1. Create a new project: `RideTogether`
2. Create a free M0 cluster (region closest to you)
3. Create a database user (username + password — save these)
4. Add your IP to the IP allowlist (or allow `0.0.0.0/0` for dev)
5. Click **Connect → Connect your application** → copy the connection string
6. Paste into `.env` as `MONGODB_URI`

Verify connection in backend — add a simple Mongoose connection check log.

---

### Day 4 — Initialize Mobile App (2–3 h)

```bash
# From repo root
npx create-expo-app mobile --template blank-typescript
cd mobile

# Core dependencies
npx expo install expo-router expo-status-bar expo-font
npx expo install @react-navigation/native @react-navigation/stack
npx expo install react-native-screens react-native-safe-area-context
npx expo install react-native-gesture-handler
npx expo install axios
npx expo install expo-secure-store     # for JWT token storage

# Auth libraries (install now, configure in Week 2)
npm install @react-native-google-signin/google-signin
npx expo install expo-apple-authentication
```

**[MANUAL]** Start the app on emulator:
```bash
npx expo start --android    # or --ios
```

Verify: blank app launches on emulator.

---

### Day 5 — Repo Structure & Dev Workflow (1–2 h)

- Organize as monorepo: `backend/` and `mobile/` at root
- Add root `.gitignore` covering `node_modules`, `.env`, `.expo`, `dist`
- Add `backend/.env.example` with placeholder values (commit this, not `.env`)
- Set up ESLint + Prettier in both projects (NestJS scaffold includes these; add to mobile)
- Test that `npm run lint` passes in backend

**Milestone check:** Backend serves `GET /` returning 200. Mobile app renders on emulator. Both are in git.

---

## Week 2 — Backend: Auth Module

**Goal:** Working register, login, Google Sign-In, and Apple Sign-In endpoints. JWT issued for all paths.

### Day 1 — User Schema & Registration (2–3 h)

Create `users/user.schema.ts`:
```ts
// Fields: email, passwordHash, name, provider ('local'|'google'|'apple'), providerId
```

Create `users/users.service.ts`:
- `create(dto)` — hash password with bcrypt, save user
- `findByEmail(email)`
- `findOrCreateOAuth(provider, providerId, email, name)` — upsert for social login

Create `POST /auth/register` endpoint with validation (`class-validator`):
- Body: `{ email, password, name }`
- Returns: `{ access_token }` JWT

---

### Day 2 — JWT Login (2 h)

Create `auth/auth.service.ts`:
- `validateUser(email, password)` — verify bcrypt hash
- `login(user)` — sign and return JWT

Create `auth/jwt.strategy.ts` — Passport JWT strategy, validates token and attaches user to request.

Endpoints:
- `POST /auth/login` → `{ access_token }`
- `GET /auth/me` (protected) → returns current user

Test with Postman: register → login → call `/auth/me` with Bearer token.

---

### Day 3 — Google OAuth Token Verification (2–3 h)

The mobile app will send a Google ID token; the backend verifies it.

```bash
npm install google-auth-library
```

In `auth/auth.service.ts` add:
```ts
async googleLogin(idToken: string) {
  // Verify token with Google's OAuth2Client
  // Extract email, name, sub (Google user ID)
  // Call users.findOrCreateOAuth('google', sub, email, name)
  // Return local JWT
}
```

Endpoint: `POST /auth/google` — body: `{ idToken }` → returns `{ access_token }`

**[MANUAL]** Create Google OAuth credentials:
1. Go to console.cloud.google.com
2. Create project `RideTogether`
3. Enable **Google Sign-In** (People API)
4. OAuth 2.0 Credentials → Create **OAuth client ID**
   - Type: **iOS** (for Expo/bare RN) — enter your bundle ID
   - Type: **Android** — enter package name + SHA-1 fingerprint
   - Type: **Web** — needed for Expo Go testing
5. Download the config / copy client IDs into `.env`:
   ```
   GOOGLE_WEB_CLIENT_ID=xxx.apps.googleusercontent.com
   ```
6. Add `GOOGLE_WEB_CLIENT_ID` to `auth.service.ts` for token verification

---

### Day 4 — Apple Sign-In Backend Verification (2–3 h)

Apple sends a signed JWT (identity token); backend verifies it using Apple's public keys.

```bash
npm install apple-signin-auth
# or: npm install @nicokaiser/apple-signin-auth
```

In `auth/auth.service.ts` add:
```ts
async appleLogin(identityToken: string, user?: { name }) {
  // Verify Apple identity token (checks signature against Apple public keys)
  // Extract sub (Apple user ID), email
  // Note: Apple only sends email on first login
  // Call users.findOrCreateOAuth('apple', sub, email, name)
  // Return local JWT
}
```

Endpoint: `POST /auth/apple` — body: `{ identityToken, fullName? }` → returns `{ access_token }`

**[MANUAL]** Apple Developer setup (requires paid Apple Developer account, $99/year):
1. Go to developer.apple.com → Identifiers
2. Register an App ID with **Sign in with Apple** capability enabled
3. Go to **Keys** → Create a key with Sign in with Apple enabled
4. Download the key file (`.p8`) — store securely, never commit
5. Note your: Team ID, Key ID, Bundle ID
6. Add to `.env`:
   ```
   APPLE_CLIENT_ID=com.yourcompany.ridetogether
   APPLE_TEAM_ID=XXXXXXXXXX
   ```

> **Note:** If Apple Developer account isn't available, stub the Apple endpoint for now and wire it up later. Google and email/password auth are sufficient for demo.

---

### Day 5 — Auth Testing & Guard Wiring (1–2 h)

- Apply `JwtAuthGuard` to all future protected routes
- Write basic Jest unit tests for `AuthService`:
  - `register` creates a user with hashed password
  - `login` with wrong password returns 401
  - `validateUser` returns null for unknown email
- Run: `npm run test`

**Milestone check:** All three auth flows (email, Google, Apple) return valid JWTs. `/auth/me` returns user data with a valid token and 401 without one.

---

## Week 3 — Backend: Rides Module

**Goal:** Full ride API — create, list (with radius filter), get by ID, join. Geospatial indexing working.

### Day 1 — Ride Schema & 2dsphere Index (2 h)

Create `rides/ride.schema.ts`:
```ts
Ride {
  title: string
  description?: string
  date: Date
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: [Number]   // [longitude, latitude]
  }
  distanceKm?: number       // planned ride distance
  creatorId: ObjectId (ref: User)
  participants: ObjectId[]  (ref: User)
}
```

Add index in schema:
```ts
RideSchema.index({ location: '2dsphere' });
```

---

### Day 2 — Ride CRUD Endpoints (3 h)

```
POST   /rides              (protected) — create ride
GET    /rides              — list rides (with radius filter)
GET    /rides/:id          — get single ride with creator + participants
PATCH  /rides/:id          (protected, creator only) — update ride
DELETE /rides/:id          (protected, creator only) — delete ride
```

`GET /rides` query params:
- `lat` + `lng` + `radius` (km) — returns rides within radius using `$near`
- Falls back to all rides if no location provided

Mongoose query for radius:
```ts
location: {
  $near: {
    $geometry: { type: 'Point', coordinates: [lng, lat] },
    $maxDistance: radiusKm * 1000   // metres
  }
}
```

---

### Day 3 — Join Ride Endpoint (1–2 h)

```
POST /rides/:id/join    (protected) — add current user to participants[]
POST /rides/:id/leave   (protected) — remove current user from participants[]
```

- Prevent duplicate joins (use `$addToSet`)
- Prevent creator from joining their own ride (or allow — your call)
- Return updated participant count

---

### Day 4 — API Polish & Validation (2 h)

- Add `class-validator` DTOs for all ride endpoints
- Add proper error responses (404 for not found, 403 for unauthorized edit)
- Add pagination to `GET /rides` (`page` + `limit` query params, default limit 20)
- Populate `creatorId` with `{ name }` only (no email/password) in list response

---

### Day 5 — Backend Integration Testing (2–3 h)

Test all endpoints manually in Postman:
- [ ] Register user A and user B
- [ ] Login as A → get token
- [ ] Create a ride as A
- [ ] Login as B → join the ride
- [ ] `GET /rides?lat=48.8566&lng=2.3522&radius=50` returns the ride
- [ ] B cannot delete A's ride (403)
- [ ] A can delete the ride

Write unit tests for `RidesService`:
- Create ride saves correct schema
- `findNearby` returns rides within radius
- `join` adds user to participants idempotently

**Milestone check:** Full API is testable via Postman. All ride operations work. Geospatial filtering returns correct results.

---

## Week 4 — Mobile App: Screens & API Integration

**Goal:** Working mobile app — auth screens, ride list, create ride, join ride, map.

### Day 1 — Navigation & Auth Screens (3 h)

Set up navigation stack:
```
AuthStack:
  LoginScreen
  RegisterScreen

AppStack (requires JWT):
  RideListScreen
  RideDetailScreen
  CreateRideScreen
  ProfileScreen
```

Create `LoginScreen`:
- Email + password fields
- "Sign in with Google" button
- "Sign in with Apple" button (show only on iOS)
- On success: store JWT in `expo-secure-store`, navigate to AppStack

Create `RegisterScreen`:
- Name, email, password fields
- Link to Login

Create `api.ts` (Axios instance):
```ts
// Base URL from env, attaches Authorization: Bearer <token> from SecureStore
```

---

### Day 2 — Google Sign-In (Mobile) (2–3 h)

```bash
# Already installed in Week 1
# Configure @react-native-google-signin/google-signin
```

**[MANUAL]** Configure in `app.json` / `app.config.js`:
```json
{
  "expo": {
    "android": { "googleServicesFile": "./google-services.json" },
    "ios": { "googleServicesFile": "./GoogleService-Info.plist" }
  }
}
```

**[MANUAL]** Download `google-services.json` (Android) and `GoogleService-Info.plist` (iOS) from the Google Cloud Console project created in Week 2. Place in `mobile/`.

Flow:
```ts
GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });
const { idToken } = await GoogleSignin.signIn();
const { access_token } = await api.post('/auth/google', { idToken });
// Store access_token, navigate to AppStack
```

---

### Day 3 — Apple Sign-In (Mobile) + Auth Token Persistence (2–3 h)

```ts
import * as AppleAuthentication from 'expo-apple-authentication';

const credential = await AppleAuthentication.signInAsync({
  requestedScopes: [
    AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
    AppleAuthentication.AppleAuthenticationScope.EMAIL,
  ],
});
const { access_token } = await api.post('/auth/apple', {
  identityToken: credential.identityToken,
  fullName: credential.fullName,
});
```

Token persistence:
- On app launch, read token from `SecureStore`
- If token exists and not expired → navigate to AppStack directly
- If expired → navigate to LoginScreen (no auto-refresh for MVP)

---

### Day 4 — Ride List Screen & Ride Detail (3 h)

`RideListScreen`:
- On mount: request location permission (`expo-location`)
- Fetch `GET /rides?lat=&lng=&radius=50`
- Render list of ride cards (title, date, creator name, participant count, distance)
- Pull-to-refresh
- Radius selector (25 / 50 / 100 km toggle)
- "Create Ride" FAB (floating action button)

`RideDetailScreen`:
- Show full ride info
- Participant list (names)
- "Join Ride" / "Leave Ride" button
- If current user is creator: show "Delete" option

---

### Day 5 — Create Ride Screen & Map Integration (3–4 h)

`CreateRideScreen`:
- Title field
- Date + time picker (`@react-native-community/datetimepicker`)
- Distance (km) input
- Location picker (see below)
- Submit → `POST /rides`

Location picker options (choose one):
- **Option A (simple):** Use device's current GPS location (`expo-location`) — one tap to use current location
- **Option B (map picker):** Embed Google Maps (`react-native-maps`) with a draggable pin

Install for maps:
```bash
npx expo install react-native-maps
```

**[MANUAL]** Add Google Maps API key to `app.json`:
```json
{
  "expo": {
    "android": { "config": { "googleMaps": { "apiKey": "YOUR_KEY" } } },
    "ios": { "config": { "googleMapsApiKey": "YOUR_KEY" } }
  }
}
```

**[MANUAL]** Enable Maps SDK for Android and iOS in Google Cloud Console.

`ProfileScreen`:
- Display name, email, provider (Google/Apple/email)
- List of rides created by user
- Logout button (clears SecureStore token)

**Milestone check:** Full user flow works end-to-end on emulator: register/login (all three methods) → see nearby rides → create a ride → join a ride → view profile.

---

## Week 5 — UX Polish, Testing & Pre-Deployment

**Goal:** App feels complete. No obvious bugs. Ready for deployment.

### Day 1 — UX Polish (3 h)

- Add loading spinners to all async operations
- Add empty state for ride list ("No rides nearby — be the first to create one!")
- Add error toasts/alerts for network failures
- Disable submit buttons during API calls (prevent double-submit)
- Add pull-to-refresh on Ride List
- Format dates consistently (e.g. "Saturday, 12 Apr · 08:00")
- Truncate long ride titles in list cards

---

### Day 2 — UI Consistency Pass (2 h)

Define a simple theme file:
```ts
// theme.ts
export const colors = { primary: '#1E90FF', ... }
export const spacing = { sm: 8, md: 16, lg: 24 }
export const fonts = { ... }
```

Apply consistently across all screens:
- Typography scale (headings, body, captions)
- Button styles (primary, secondary, destructive)
- Card styles
- Input field styles

---

### Day 3 — Backend Tests (2–3 h)

Write/complete Jest tests for:
- `AuthService`: register, login, googleLogin token verification (mock Google library)
- `UsersService`: findByEmail, findOrCreateOAuth idempotency
- `RidesService`: create, findNearby with coordinates, join/leave, creator-only delete

Run full test suite:
```bash
cd backend && npm run test
```

Target: all tests passing. Aim for coverage on service layer.

---

### Day 4 — Manual QA Pass (2–3 h)

Test on a real device if possible (Android APK sideload or Expo Go). Run through all scenarios:

- [ ] Register with email/password
- [ ] Login with email/password
- [ ] Login with Google
- [ ] Login with Apple (iOS only)
- [ ] JWT persists across app restarts
- [ ] Logout clears session
- [ ] Create a ride with map pin
- [ ] Ride appears in list within radius
- [ ] Ride does NOT appear outside radius
- [ ] Join a ride
- [ ] Leave a ride
- [ ] Cannot join the same ride twice
- [ ] Creator can delete their ride
- [ ] Non-creator cannot delete a ride
- [ ] App handles no internet connection gracefully

---

### Day 5 — Bug Fixes & Final Cleanup (2–3 h)

- Fix all bugs found in Day 4 QA
- Remove all `console.log` debug statements
- Remove hardcoded URLs (use env config)
- Audit `.env.example` — ensure all required keys are documented
- Final `npm run lint` pass on both projects

**Milestone check:** All QA checklist items pass. Zero lint errors. Test suite passes.

---

## Week 6 — Deployment, Production Hardening & Presentation

**Goal:** Live backend URL, installable APK, demo-ready.

### Day 1 — Hosting Platform Decision & Backend Deploy (3–4 h)

**[MANUAL]** Choose and set up hosting:

**If Railway:**
1. Create account at railway.app
2. New project → Deploy from GitHub repo
3. Select `backend/` as root directory
4. Railway auto-detects Node.js and sets start command
5. Add environment variables in Railway dashboard:
   - `MONGODB_URI`
   - `JWT_SECRET`
   - `GOOGLE_WEB_CLIENT_ID`
   - `NODE_ENV=production`
   - `PORT=3000` (Railway sets this automatically, but confirm)
6. Enable custom domain or use the Railway-provided `.railway.app` URL

**If Fly.io:**
```bash
npm install -g flyctl
cd backend
fly launch    # follows interactive setup
fly secrets set MONGODB_URI="..." JWT_SECRET="..."
fly deploy
```

Verify: `curl https://your-backend-url/auth/me` returns 401 (not a 502/timeout).

---

### Day 2 — Production MongoDB & Security Hardening (2 h)

**[MANUAL]** MongoDB Atlas production config:
1. In Atlas, update IP Allowlist:
   - Add your hosting platform's IP range (Railway: `0.0.0.0/0` with auth is acceptable for MVP)
   - Or use Atlas private networking if on paid plan
2. Confirm the Atlas cluster is M0 free tier (sufficient for demo)
3. Create a read-write user specifically for production (don't reuse dev credentials)

Backend hardening:
- Add `helmet` middleware: `npm install helmet` → `app.use(helmet())`
- Add CORS to allow mobile app requests only:
  ```ts
  app.enableCors({ origin: true })  // for mobile, origin doesn't apply — this is fine
  ```
- Set JWT expiry to 7 days (reasonable for MVP)

---

### Day 3 — Mobile App Production Config & Build (3–4 h)

**[MANUAL]** Update mobile app config for production:

In `mobile/.env` (or `app.config.js`):
```
API_BASE_URL=https://your-production-backend-url
```

Ensure `axios` instance uses this URL (not `localhost`).

**Build Android APK for distribution:**

```bash
# If using Expo EAS (recommended)
npm install -g eas-cli
eas login
eas build:configure

# Build APK (not AAB) for direct install
eas build --platform android --profile preview
```

**[MANUAL]** In `eas.json` set up preview profile:
```json
{
  "build": {
    "preview": {
      "android": { "buildType": "apk" }
    }
  }
}
```

EAS builds in the cloud and gives you a download link (~15–30 min build time).

**[MANUAL]** For iOS (TestFlight — optional, requires Apple Developer account):
```bash
eas build --platform ios --profile preview
# Then submit via: eas submit --platform ios
```

---

### Day 4 — Smoke Testing Production & Seed Data (2–3 h)

Test the deployed backend + built APK together:
- [ ] Install APK on Android device
- [ ] Register a new account (hits production API)
- [ ] Create a ride
- [ ] Ride appears in list with correct location
- [ ] Join the ride from a second account

**[MANUAL]** Seed demo data for presentation:
Create a script `backend/scripts/seed.ts`:
```ts
// Creates 2–3 demo user accounts
// Creates 5–8 rides scattered around a chosen demo location
// Use coordinates near where you'll be presenting
```

Run once:
```bash
npx ts-node backend/scripts/seed.ts
```

Verify rides appear in the app at the demo location.

---

### Day 5 — Presentation Preparation (2–3 h)

**Demo script:**
1. Open app → show Login screen
2. Sign in with Google (live, using real account)
3. Show Ride List — nearby seeded rides appear on screen
4. Open a ride → show detail, participants
5. Join a ride → participant count updates
6. Create a new ride → pick location on map, set date/time → submit
7. Show the new ride appears in the list
8. Show Profile screen → logout
9. Login as second pre-seeded account → show the joined ride in that user's context

**[MANUAL]** Preparation checklist:
- [ ] Charge device, disable notifications, set Do Not Disturb
- [ ] Confirm WiFi/mobile data works at presentation venue
- [ ] Test demo on venue network the day before (MongoDB Atlas IPs must allow it)
- [ ] Have APK download link ready as backup if device swap needed
- [ ] Screenshot/record backup video of full flow in case of live demo failure
- [ ] Keep backend Railway dashboard open to monitor logs during demo

**Presentation talking points:**
- Architecture diagram (RN → NestJS → MongoDB Atlas)
- Geospatial query explanation (`2dsphere` index + `$near`)
- Auth flow (OAuth token → backend verification → local JWT)
- What you'd add next: push notifications, ride chat, Strava integration

---

## Summary Timeline

| Week | Focus | Key Output |
|------|-------|------------|
| 1 | Environment setup, project scaffold | Both apps run locally, DB connected |
| 2 | Auth module (email + Google + Apple) | All auth flows return JWTs |
| 3 | Rides API (CRUD + geospatial) | Full API testable in Postman |
| 4 | Mobile screens + API integration | End-to-end flow on emulator |
| 5 | UX polish + testing + QA | Bug-free, tested, lint-clean |
| 6 | Deploy + APK build + demo prep | Live backend, installable app, demo ready |

---

## Key External Accounts Needed

| Service | When Needed | Cost |
|---------|-------------|------|
| MongoDB Atlas | Week 1, Day 3 | Free |
| Google Cloud Console | Week 2, Day 3 | Free |
| Apple Developer Program | Week 2, Day 4 | $99/year |
| Railway / Fly.io | Week 6, Day 1 | ~$5/mo or free tier |
| Expo / EAS | Week 6, Day 3 | Free for limited builds |

> Apple Developer account is the only paid prerequisite. If unavailable, Apple Sign-In can be stubbed and the demo can use Google + email/password without loss of core feature demonstration.

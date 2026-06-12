# External Integrations

**Analysis Date:** 2026-06-12

## APIs & External Services

**Google OAuth2:**
- Google Sign-In integration for mobile and web
  - SDK/Client: `google-auth-library` 9.15.0 (backend token verification)
  - Implementation: OAuth2Client (`backend/src/auth/auth.service.ts:118-168`)
  - Token verification: ID token verified against Google's public keys
  - Fallback logic: If Google ID not found, creates new user or links to existing email account

**Google Maps:**
- Maps visualization in mobile app
  - SDK/Client: `react-native-maps` 1.20.1 (mobile only)
  - Configuration: Google API key in `mobile/google-services.json`
  - Usage: Ride location display and geospatial queries

**Maps API (Backend):**
- Geospatial ride queries
  - MongoDB 2dsphere index on `Ride.location`
  - No direct HTTP calls to Google Maps API (uses MongoDB's native geospatial operators)
  - Coordinates: GeoJSON Point format [longitude, latitude] (NOT swapped)

## Data Storage

**Databases:**
- MongoDB Atlas (Cloud)
  - Connection: `MONGODB_URI` environment variable
  - Client: Mongoose 9.4.1 (ODM)
  - Collections:
    - `users` - User profiles, auth, friends, notifications
    - `rides` - Ride posts with geolocation, participants, feedback
    - `bikes` - User bike profiles (type, brand, model)
  - Pool Size: 5 max connections (Atlas M0 safe limit)
  - Indexes: 2dsphere on Ride.location for radius queries

**File Storage:**
- Local filesystem only (no cloud storage detected)
- Bike images: Base64-encoded and stored in request body (8MB max limit in `backend/src/main.ts`)

**Caching:**
- React Query (@tanstack/react-query) on mobile - in-memory client cache
- No server-side caching (Redis or Memcached) configured

## Authentication & Identity

**Auth Provider:**
- Custom JWT-based (self-hosted)
  - Implementation: @nestjs/jwt, @nestjs/passport
  - Strategy: JwtStrategy (`backend/src/auth/strategies/jwt.strategy`)
  - Token lifetime: 30 days
  - Secret: `JWT_SECRET` environment variable
  - Guards: JwtAuthGuard applied to protected routes

**Registration Methods:**
- Email + Password - bcrypt hashing (12 rounds)
- Google OAuth2 - ID token verification
- Apple ID - stub field in schema, not yet implemented (`appleId` in User model)

**Protected Routes:**
- All ride/user mutation endpoints require JWT token
- Bearer token: `Authorization: Bearer <token>` header
- Token decoded and user ID extracted via Passport JWT strategy

## Monitoring & Observability

**Error Tracking:**
- Not configured (none detected)

**Logs:**
- Console output via NestJS Logger
- Request logging: HTTP method, path, status code, duration (ms)
- MongoDB connection state: Connected/Error events logged
- No external log aggregation (ELK, Datadog, etc.)

## CI/CD & Deployment

**Hosting:**
- Backend: Railway or Render (per CLAUDE.md — not yet deployed)
- Mobile: Expo for managed development; APK build required for production
- Web: Vercel (Next.js native) or other static host

**CI Pipeline:**
- Not configured in repo (none detected)

**Environment Configuration:**
- Backend: `.env` file with MONGODB_URI and JWT_SECRET
- Mobile: `.env` file with EXPO_PUBLIC_API_URL
- Secrets: Environment variables only (no committed .env files)

## Webhooks & Callbacks

**Incoming:**
- None configured
- Potential: Google OAuth callback (handled via client-side token)

**Outgoing:**
- Email notifications: Custom SMTP implementation (`backend/src/auth/auth.service.ts:448-562`)
  - Host: `SMTP_HOST` or `MAILPIT_SMTP_HOST` (dev fallback: localhost:1025)
  - Port: `SMTP_PORT` or `MAILPIT_SMTP_PORT` (dev fallback: 1025)
  - From: `SMTP_FROM` or "RideTogether <no-reply@ridetogether.local>"
  - Trigger: Password reset emails only
  - Protocol: Raw SMTP/EHLO (no library dependency)

## Environment Configuration

**Required env vars (Backend):**
- `MONGODB_URI` - MongoDB Atlas connection string (format: `mongodb+srv://user:password@cluster.mongodb.net/dbname`)
- `JWT_SECRET` - Secret key for signing/verifying JWT tokens (minimum 32 characters recommended)
- `GOOGLE_CLIENT_ID` - Google OAuth2 client ID (for ID token verification)

**Optional env vars (Backend):**
- `PORT` - Server port (default: 3000)
- `SMTP_HOST` - Mail server hostname (default: localhost)
- `SMTP_PORT` - Mail server port (default: 1025)
- `SMTP_FROM` - Sender email address (default: RideTogether <no-reply@ridetogether.local>)
- `MAILPIT_SMTP_HOST` - Mailpit (dev tool) hostname (fallback for SMTP_HOST)
- `MAILPIT_SMTP_PORT` - Mailpit port (fallback for SMTP_PORT)

**Mobile env vars:**
- `EXPO_PUBLIC_API_URL` - Backend API endpoint (default: http://localhost:3000)

**Secrets location:**
- Backend: `.env` file (in `backend/` directory, NOT committed)
- Mobile: `.env` file (in `mobile/` directory, NOT committed)
- Example templates: `backend/.env.example`, `mobile/.env.example`

## Authentication Flow

**Email + Password Registration:**
1. Client POST `/auth/register` with email, password, username, name
2. Backend hashes password (bcrypt 12 rounds), creates user, returns JWT
3. User authenticated: JWT stored in secure storage (mobile) or localStorage (web)

**Email + Password Login:**
1. Client POST `/auth/login` with email, password
2. Backend compares bcrypt hash, returns JWT if valid
3. Token stored in persistent storage

**Google Sign-In:**
1. Mobile/Web obtains ID token from Google (client-side)
2. Client POST `/auth/google-signin` with idToken
3. Backend verifies token with Google's public keys (OAuth2Client)
4. If googleId matches, returns JWT; if email matches, links googleId; otherwise creates user
5. User authenticated with returned JWT

**JWT Guard:**
- Applied to protected endpoints (@UseGuards(JwtAuthGuard))
- Extracts token from Authorization header, verifies signature
- Injects user ID (sub claim) into request via Passport strategy

## Data Integration Patterns

**Geospatial Ride Discovery:**
- User location sent to backend with latitude/longitude
- Converts to GeoJSON Point [longitude, latitude] format
- MongoDB `$near` operator queries rides within radius (requires 2dsphere index)
- No external maps API calls (pure MongoDB geo queries)

**Friend System:**
- Bidirectional friendship: Both users store ObjectId references
- Friend requests: Stored in `friendRequestIds` array until accepted
- No external social network integration

**Ride Participants:**
- Stored as array of User ObjectIds in Ride.participants
- $addToSet prevents duplicates on join
- No real-time sync (polling or WebSocket) — REST API only

---

*Integration audit: 2026-06-12*

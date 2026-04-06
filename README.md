# RideTogether

# 🚴‍♂️ Cycling Social App — Project Roadmap

## 1. Purpose & Vision

### Problem
Cyclists often ride alone despite wanting to connect with others. Existing apps (e.g. Strava, Komoot) focus on tracking or route planning, but **do not effectively help riders discover and join rides nearby in real time**.

### Solution
This app enables cyclists to:
- Create and share planned rides
- Discover rides nearby based on location
- Join other riders easily

### Core Value Proposition
> “Find people to ride with — simply and locally.”

This project prioritizes:
- Simplicity
- Real usability
- A clean, working product over feature overload

---

## 2. Scope (MVP)

### Core Features
- User authentication (register/login)
- Create a ride:
  - Title
  - Location (map-based or coordinates)
  - Date & time
- Discover rides:
  - Filter by radius (e.g. 50–100 km)
- Join a ride
- Basic user profile

### Out of Scope (for MVP)
- Advanced route planning
- Full training tracking system
- Bike builder / equipment system
- Complex AI features
- Deep third-party integrations

---

## 3. Tech Stack

### Frontend (Mobile)
- React Native
- Optional: Expo (for faster setup)

### Backend
- NestJS (Node.js)
- REST API architecture

### Database
- MongoDB (Atlas)
- Geospatial queries for location-based filtering

### Hosting / Deployment
- Backend: Railway or Render
- Database: MongoDB Atlas (free tier)
- Mobile:
  - Android APK (for demo/testing)
  - Optional: TestFlight / Play Store later

### Maps & Location
- Google Maps API (basic integration)

---

## 4. High-Level Architecture
Mobile App (React Native) ↓ REST API (NestJS) ↓ MongoDB Atlas

### Key Backend Modules
- Auth Module
- User Module
- Ride Module

---

## 5. Data Model (Simplified)

### User
```ts
User {
  _id: string
  email: string
  password: string (hashed)
  name: string
}
```

### Ride
```ts
Ride {
  _id: string
  title: string
  date: Date
  location: {
    type: "Point",
    coordinates: [longitude, latitude]
  }
  creatorId: string
  participants: string[]
}
```

## 6. Core Technical Concepts

### Geospatial Queries
- Use MongoDB `2dsphere` index
- Query rides within a radius:
  - `$near` or `$geoWithin`

### Authentication
- JWT-based authentication
- Protected endpoints for ride creation/joining

## 7. Development Phases

### Phase 1 — Setup & Foundation
- Initialize repositories
- Setup NestJS backend
- Connect MongoDB Atlas
- Setup React Native project

**Output:**
- Running backend
- Basic mobile app scaffold

### Phase 2 — Backend Core
- Implement:
  - User authentication (JWT)
  - Ride creation
  - Ride retrieval (with radius filter)
  - Join ride

**Output:**
- Fully functional API (testable via Postman)

### Phase 3 — Mobile Integration
- Implement:
  - Login/Register screens
  - Ride list screen
- Connect API to frontend

**Output:**
- User can log in and view rides

### Phase 4 — Core User Flow
- Add:
  - Create Ride screen
  - Join Ride functionality
  - Basic map integration (optional but recommended)

**Output:**
- Full user flow:
  - Create → Discover → Join

### Phase 5 — UX & Polish
- Improve:
  - UI consistency
  - Loading states
  - Empty states
- Add basic profile screen

**Output:**
- App feels complete and usable

### Phase 6 — Deployment
- Deploy backend (Railway / Render)
- Configure environment variables
- Connect production DB
- Build mobile app (APK or equivalent)

**Output:**
- Live backend
- Installable app

### Phase 7 — Demo & Presentation
- Seed database with sample rides
- Prepare demo scenarios:
  - User logs in
  - Sees nearby rides
  - Joins a ride
- Optional: involve friends for realism

**Output:**
- Stable, presentable product

## 8. Deployment Strategy

### Backend
- Deploy via Git-based deployment (Railway/Render)
- Use environment variables for:
  - DB connection
  - JWT secret

### Database
- MongoDB Atlas (free tier)
- Configure IP access + credentials

### Mobile App
- Build APK for Android
- Distribute manually for demo/testing

## 9. Constraints & Principles

### Constraints
- Limited development time (part-time effort)
- Low-cost / free infrastructure
- No reliance on complex external APIs

### Principles
- Keep scope minimal
- Prioritize working features over ideas
- Avoid overengineering
- Focus on one strong use case

## 10. Future Extensions (Optional)
- Notifications (ride reminders)
- Chat per ride
- Strava integration (if API access available)
- Ride recommendations
- Gamification (streaks, participation stats)

## 11. Success Criteria

A successful project means:
- The app is fully functional end-to-end
- Backend is deployed and accessible
- Mobile app is installable and usable
- Core feature (finding and joining rides) works reliably
- Demonstration is smooth and realistic

## 12. Summary

This project is not about building the biggest cycling app.

It is about building: **a small, focused, real-world product that works.**

If executed correctly, it delivers:
- Practical full-stack experience
- A strong portfolio project
- A clean and defensible academic submission

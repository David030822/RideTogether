---
status: testing
phase: 03-backend-auth-email-password
source: [03-01-SUMMARY.md, 03-02-SUMMARY.md]
started: 2026-04-14T00:00:00Z
updated: 2026-04-14T00:00:00Z
---

## Current Test

number: 2
name: Register a new user
expected: |
  POST http://localhost:3000/auth/register
  Body: { "email": "test@example.com", "password": "password123" }

  Response: HTTP 201 with body { "token": "<jwt-string>" }
  The token is a valid JWT (three base64 segments separated by dots).
awaiting: user response

## Tests

### 1. Cold Start Smoke Test
expected: |
  Kill any running backend server. Start the NestJS backend from scratch:
    cd backend && npm run start:dev
  Server boots without errors. No "Error: JWT_SECRET environment variable is not set" thrown at startup (only if JWT_SECRET is missing from .env). The server reaches "NestApplication successfully started" log line.
result: pass

### 2. Register a new user
expected: |
  POST http://localhost:3000/auth/register
  Body: { "email": "test@example.com", "password": "password123" }

  Response: HTTP 201 with body { "token": "<jwt-string>" }
  The token is a valid JWT (three base64 segments separated by dots).
result: [pending]

### 3. Register with duplicate email returns 409
expected: |
  POST http://localhost:3000/auth/register
  Body: { "email": "test@example.com", "password": "password123" }  (same email as test 2)

  Response: HTTP 409 Conflict — not 500, not 400.
result: [pending]

### 4. Register with invalid email returns 400
expected: |
  POST http://localhost:3000/auth/register
  Body: { "email": "not-an-email", "password": "password123" }

  Response: HTTP 400 Bad Request with validation error message.
result: [pending]

### 5. Login with correct credentials returns 200
expected: |
  POST http://localhost:3000/auth/login
  Body: { "email": "test@example.com", "password": "password123" }

  Response: HTTP 200 (not 201) with body { "token": "<jwt-string>" }.
result: [pending]

### 6. Login with wrong password returns 401
expected: |
  POST http://localhost:3000/auth/login
  Body: { "email": "test@example.com", "password": "wrongpassword" }

  Response: HTTP 401 Unauthorized.
result: [pending]

### 7. Get profile with valid token
expected: |
  GET http://localhost:3000/auth/me
  Header: Authorization: Bearer <token-from-test-5>

  Response: HTTP 200 with body containing { id, email, name, createdAt }.
  The response must NOT contain passwordHash, googleId, or appleId fields.
result: [pending]

### 8. Get profile without token returns 401
expected: |
  GET http://localhost:3000/auth/me
  (No Authorization header)

  Response: HTTP 401 Unauthorized.
result: [pending]

## Summary

total: 8
passed: 1
issues: 0
pending: 7
skipped: 0

## Gaps

[none yet]

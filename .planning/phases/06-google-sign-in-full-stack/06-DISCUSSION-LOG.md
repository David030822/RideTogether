# Phase 6: Google Sign-In (Full Stack) - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-05-06
**Phase:** 06-google-sign-in-full-stack
**Areas discussed:** Google SDK library, Button placement, Account linking, Backend endpoint

---

## Google SDK Library

| Option | Description | Selected |
|--------|-------------|----------|
| @react-native-google-signin/google-signin | Native module, industry standard, EAS required, needs SHA-1, best UX (native account picker) | ✓ |
| expo-auth-session | Browser-based OAuth, works in Expo Go, returns authorization code (not idToken directly) | |

**User's choice:** @react-native-google-signin/google-signin (latest stable v15+)
**Notes:** ROADMAP success criteria explicitly require EAS dev build — Expo Go not the target.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Latest stable (v15+) | Current maintained version | ✓ |
| You decide | Let researcher pin based on Expo SDK + RN version | |

**User's choice:** Latest stable (v15+)

---

| Option | Description | Selected |
|--------|-------------|----------|
| Not yet — all setup needed | Google Cloud Console setup, OAuth client IDs, SHA-1 registration all part of Phase 6 | ✓ |
| Partially done | Some credentials already created | |
| Already fully set up | Everything registered | |

**User's choice:** Not yet — all setup needed
**Notes:** Google Cloud Console project, OAuth clients, and SHA-1 fingerprints must all be set up as part of this phase.

---

## Button Placement

| Option | Description | Selected |
|--------|-------------|----------|
| Below form, with "or" divider | Email/password primary, Google secondary below with divider | ✓ |
| Above form, Google first | Google primary, email/password secondary | |
| You decide | Planner chooses based on conventions | |

**User's choice:** Below form, with "or" divider

---

| Option | Description | Selected |
|--------|-------------|----------|
| Both screens | Google button on both login.tsx and register.tsx | ✓ |
| Login screen only | Google on login.tsx only | |

**User's choice:** Both screens

---

| Option | Description | Selected |
|--------|-------------|----------|
| Google-branded (Recommended) | GoogleSigninButton component, white with G logo, follows Google guidelines | ✓ |
| App-styled, plain text | Same blue button style as email/password | |
| You decide | Planner chooses | |

**User's choice:** Google-branded (GoogleSigninButton component)

---

## Account Linking

| Option | Description | Selected |
|--------|-------------|----------|
| Auto-link the accounts | If Google email matches existing user, set googleId and issue JWT — transparent to user | ✓ |
| Block with clear error | Return 409, "sign in with your password" | |
| You decide | Planner decides linking strategy | |

**User's choice:** Auto-link the accounts

---

## Backend Endpoint

| Option | Description | Selected |
|--------|-------------|----------|
| Extend AuthController | Add googleSignIn() to existing controller, same module | ✓ |
| New GoogleAuthController | Separate controller file | |

**User's choice:** Extend AuthController

---

| Option | Description | Selected |
|--------|-------------|----------|
| google-auth-library | Official Google client, OAuth2Client.verifyIdToken() | ✓ |
| Manual JWT verification | Fetch JWKS, verify manually | |

**User's choice:** google-auth-library
**Notes:** STATE.md flags version pinning — researcher should verify Railway/Render Node.js runtime version before pinning.

---

| Option | Description | Selected |
|--------|-------------|----------|
| idToken only | Mobile sends { idToken: string }, minimal surface area | ✓ |
| idToken + serverAuthCode | Enables backend Google API access — not needed for MVP | |
| You decide | Planner determines DTO shape | |

**User's choice:** idToken only

---

## Claude's Discretion

None — user made explicit choices for all options presented.

## Deferred Ideas

None — discussion stayed within phase scope.

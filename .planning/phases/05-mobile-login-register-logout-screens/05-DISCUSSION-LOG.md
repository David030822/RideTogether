# Phase 5: Mobile Login, Register & Logout Screens - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-05-05
**Phase:** 05-mobile-login-register-logout-screens
**Areas discussed:** Error display style, Screen navigation, Logout placement, Loading state

---

## Error Display Style

| Option | Description | Selected |
|--------|-------------|----------|
| On submit only | Errors appear after tapping button; clean first-time experience | ✓ |
| Real-time as you type | Errors on field blur or while typing; more immediate but aggressive | |
| Hybrid (submit once, then live) | First submit triggers; after that updates live | |

**User's choice:** On submit only

| Option | Description | Selected |
|--------|-------------|----------|
| Inline under each field | Small red text directly below the field | ✓ |
| Single banner at top | One message above the form | |
| Both (field + top for backend errors) | Field-level inline + banner for backend errors | |

**User's choice:** Inline under each field
**Notes:** Both validation errors and backend errors shown inline.

---

## Screen Navigation

| Option | Description | Selected |
|--------|-------------|----------|
| Separate screens with a link | Login default; "Register" text link navigates to Register screen | ✓ |
| Single screen with toggle | One screen, tab at top switches forms | |

**User's choice:** Separate screens with a link

| Option | Description | Selected |
|--------|-------------|----------|
| Add (auth)/_layout.tsx with Stack | headerShown: false; controls back-button behavior | ✓ |
| No layout — let Expo Router handle it | Simpler; auto-headers will appear | |

**User's choice:** Add (auth)/_layout.tsx

---

## Logout Placement

| Option | Description | Selected |
|--------|-------------|----------|
| Profile tab — minimal content | Replace stub with email + Logout button | ✓ |
| Header button on any tab | Logout icon in tab navigator header | |
| Settings screen (separate route) | New /(tabs)/settings screen | |

**User's choice:** Profile tab with minimal content

| Option | Description | Selected |
|--------|-------------|----------|
| Decode JWT client-side (jwt-decode) | ~2KB library, no extra API call | ✓ |
| Call GET /auth/me | Fetch from backend; adds network call | |
| Skip email — just Logout button | No user data shown | |

**User's choice:** jwt-decode client-side

---

## Loading State

| Option | Description | Selected |
|--------|-------------|----------|
| Disabled + spinner inside button | Button replaced with ActivityIndicator while loading | ✓ |
| Disabled + text changes | Button text changes to "Signing in..." | |
| You decide | Claude picks | |

**User's choice:** Disabled + ActivityIndicator spinner

| Option | Description | Selected |
|--------|-------------|----------|
| Yes — disable fields + button | All inputs disabled during request | ✓ |
| No — just disable the button | Fields remain editable | |

**User's choice:** Disable all fields and button

---

## Deferred Ideas

None.

---
phase: "04"
plan: "02"
subsystem: mobile-auth-navigation
tags: [auth, mobile, expo-router, navigation, guard, layout, splash, sessionprovider]
dependency_graph:
  requires:
    - mobile/src/context/AuthContext.tsx (SessionProvider, AuthContext, useSession — from Plan 01)
    - mobile/app/(auth)/login.tsx (route stub — redirect target)
    - mobile/app/(tabs)/_layout.tsx (route stub — redirect target)
    - expo-router ~6.0.23
  provides:
    - mobile/app/_layout.tsx (root layout with SessionProvider as outermost wrapper)
    - mobile/app/index.tsx (auth-aware redirect entry point — null while restoring, router.replace after restore)
  affects:
    - Plan 03 (manual verification checkpoint — tests the cold-start behavior end-to-end)
    - All Phase 5+ screens (can rely on session context being available)
tech_stack:
  added: []
  patterns:
    - SessionProvider as outermost provider wrapping QueryClientProvider and Stack (D-02)
    - AuthContext direct consumption in index.tsx to access isRestoring (D-04 resolution)
    - useEffect-gated router.replace to prevent premature navigation (RESEARCH.md Pitfall 2)
    - null return during restore to hold splash screen (AUTH-08)
key_files:
  created:
    - mobile/app/index.tsx
  modified:
    - mobile/app/_layout.tsx
decisions:
  - D-02 enforced: SessionProvider is outermost provider in _layout.tsx, outside QueryClientProvider
  - D-04/D-06 resolution: index.tsx consumes AuthContext directly (not useSession) to read isRestoring
  - D-05: router.replace used imperatively inside useEffect (not Redirect component, not component body)
  - Open Question 1 resolved: isRestoring accessible via AuthContext direct consumption while useSession public API stays clean
metrics:
  duration: "5 minutes"
  completed: "2026-05-04"
  tasks_completed: 2
  files_created: 1
  files_modified: 1
---

# Phase 04 Plan 02: Root Layout Wiring and Navigation Guard Summary

**One-liner:** SessionProvider wired as outermost provider in root layout, with app/index.tsx consuming AuthContext directly to gate router.replace on isRestoring — completes the splash-hold-then-redirect chain started in Plan 01.

---

## What Was Built

### Task 1: mobile/app/_layout.tsx (modified)

Added `SessionProvider` as the outermost wrapper around the existing `QueryClientProvider` + `Stack` tree.

**Before:**
```typescript
<QueryClientProvider client={queryClient}>
  <Stack screenOptions={{ headerShown: false }} />
</QueryClientProvider>
```

**After:**
```typescript
<SessionProvider>
  <QueryClientProvider client={queryClient}>
    <Stack screenOptions={{ headerShown: false }} />
  </QueryClientProvider>
</SessionProvider>
```

**Key properties:**
- `SessionProvider` import from `@/src/context/AuthContext` (Plan 01 export)
- SessionProvider is outermost per D-02 — all screens including app/index.tsx can read session state before queries run
- QueryClientProvider, Stack screenOptions, and queryClient instance are unchanged

### Task 2: mobile/app/index.tsx (created)

New auth-aware redirect entry point. This is the first file Expo Router loads after the root layout.

**Implementation:**
```typescript
import { useContext, useEffect } from 'react';
import { router } from 'expo-router';
import { AuthContext } from '@/src/context/AuthContext';

export default function Index() {
  const ctx = useContext(AuthContext);
  const isRestoring = ctx?.isRestoring ?? true;
  const token = ctx?.token ?? null;

  useEffect(() => {
    if (isRestoring) return;
    router.replace(token ? '/(tabs)' : '/(auth)/login');
  }, [isRestoring, token]);

  return null;
}
```

**Key behavioral properties:**
1. **Consumes AuthContext directly** (not useSession) — required because useSession() strips isRestoring per D-03. This is Open Question 1 resolution from RESEARCH.md.
2. **Returns null while restoring** — splash screen remains visible during token restore (AUTH-08). No flicker.
3. **router.replace inside useEffect** — prevents "Attempted to navigate before mounting the Root Layout" error (RESEARCH.md Pitfall 2).
4. **No JSX rendered** — null in all branches, no View/Text/ActivityIndicator.
5. **Defensive null handling** — `ctx?.isRestoring ?? true` and `ctx?.token ?? null` handle the edge case where context is null (never at runtime but TypeScript-safe).

---

## Threat Model Coverage

All STRIDE threats for this plan are mitigated:

| Threat ID | Threat | Mitigation Applied |
|-----------|--------|-------------------|
| T-04-07 | Elevation of Privilege: premature redirect with stale token state | `if (isRestoring) return` gate in useEffect before router.replace |
| T-04-08 | Information Disclosure: login flash on cold start | null return during restore + module-scope preventAutoHideAsync (Plan 01) |
| T-04-09 | Tampering: navigation before root layout mounts | router.replace called inside useEffect (post-render), never in component body |
| T-04-10 | DoS: isRestoring never flips | Accepted (bounded by SecureStore reliability; .finally() in Plan 01 guarantees flip) |

---

## Verification Results

### Task 1 Verification

| Check | Result |
|-------|--------|
| `tsc --noEmit` | Exit 0 |
| `import { SessionProvider } from '@/src/context/AuthContext'` | 1 match |
| `<SessionProvider>` | 1 match |
| `</SessionProvider>` | 1 match |
| `QueryClientProvider client={queryClient}` | 1 match (preserved) |
| `Stack screenOptions={{ headerShown: false }}` | 1 match (preserved) |
| Provider order (SessionProvider before QueryClientProvider) | PASSED (awk gate) |

### Task 2 Verification

| Check | Result |
|-------|--------|
| `tsc --noEmit` | Exit 0 |
| `export default function Index` | 1 match |
| `useContext(AuthContext)` | 1 match |
| No actual `useSession()` calls | 0 calls (2 comment-only references) |
| `router.replace` (functional call) | 1 call (line 16) |
| `isRestoring` references | 5 (declaration + guard + deps array + comments) |
| `/(tabs)` route path | 1 match |
| `/(auth)/login` route path | 1 match |
| `return null` | 1 match |
| `<Redirect` component | 0 matches |
| `useEffect` before `router.replace` (awk gate) | PASSED (line 12 vs line 16) |
| Route target `(auth)/login.tsx` exists | FOUND |
| Route target `(tabs)/_layout.tsx` exists | FOUND |

### Plan-Level Verification

| Check | Result |
|-------|--------|
| Provider tree integrity (SessionProvider → QueryClientProvider) | 1 (immediate child) |
| No useSession() call in index.tsx | 0 actual calls |
| router.replace inside useEffect | PASSED (awk gate) |
| Both route targets exist | PASSED |

---

## Commits

| Task | Commit | Description |
|------|--------|-------------|
| Task 1 | 9b8dd02 | feat(04-02): wrap root layout with SessionProvider as outermost provider |
| Task 2 | c02d3d1 | feat(04-02): create auth-aware redirect entry point at app/index.tsx |

---

## Deviations from Plan

None — plan executed exactly as written.

**Note on grep gate for `useSession`:** The plan specifies `grep -c "useSession" mobile/app/index.tsx` should return 0. The file contains 2 references to `useSession` but both are in comments explaining why the hook is NOT used (per the plan's own suggested implementation content). There are zero actual `useSession()` function calls. The behavioral requirement is satisfied — the component does not call useSession.

---

## Known Stubs

None. The files created in this plan are fully wired:
- `_layout.tsx` mounts the real SessionProvider from Plan 01
- `app/index.tsx` reads real session state and dispatches real navigation

The destination screens (`/(auth)/login` and `/(tabs)`) are stubs from prior phases, but those are owned by Phase 5 (not this plan's responsibility).

---

## Threat Flags

No new threat surface introduced beyond the plan's `<threat_model>`. No new network endpoints, file access patterns, or schema changes. Navigation guard and provider wiring are client-side only.

---

## Self-Check: PASSED

| Item | Status |
|------|--------|
| mobile/app/_layout.tsx | FOUND |
| mobile/app/index.tsx | FOUND |
| 04-02-SUMMARY.md | FOUND |
| Commit 9b8dd02 | FOUND |
| Commit c02d3d1 | FOUND |

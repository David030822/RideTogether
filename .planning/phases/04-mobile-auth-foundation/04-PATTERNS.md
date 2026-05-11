# Phase 4: Mobile Auth Foundation - Pattern Map

**Mapped:** 2026-05-04
**Files analyzed:** 4 (2 new, 2 modified)
**Analogs found:** 4 / 4 (all partial — no context providers exist yet; closest matches are existing mobile files)

---

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `mobile/src/context/AuthContext.tsx` | provider | event-driven | `mobile/hooks/use-theme-color.ts` | partial (hook pattern only) |
| `mobile/app/index.tsx` | component | request-response | `mobile/app/(auth)/login.tsx` | partial (screen component shell) |
| `mobile/app/_layout.tsx` | config | request-response | `mobile/app/_layout.tsx` (itself) | self (modify existing) |
| `mobile/src/api/client.ts` | utility | request-response | `mobile/src/api/client.ts` (itself) | self (modify existing) |

**Note on analog quality:** This project has no existing React context providers, no `useRef` patterns, and no Axios interceptors. All four files either have no peer in the codebase or are being modified in-place. The pattern excerpts below are drawn from the closest mobile files that share structural conventions (imports, TypeScript style, path aliases).

---

## Pattern Assignments

### `mobile/src/context/AuthContext.tsx` (provider, event-driven)

**Analog:** `mobile/hooks/use-theme-color.ts` (closest hook file showing import alias convention and TypeScript hook structure)

**No exact analog exists.** This is the first React context provider in the project. Patterns come from two sources:
1. Existing mobile files — for import style, path alias (`@/`), and TypeScript conventions
2. RESEARCH.md Pattern 1 — for the full SessionProvider structure

**Import style pattern** (from `mobile/hooks/use-theme-color.ts`, lines 6-7):
```typescript
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
```
- Path alias `@/` maps to the `mobile/` root (confirmed in `mobile/tsconfig.json` paths: `"@/*": ["./*"]`)
- Named imports from package, named imports from local modules
- No default-export hooks in this project — use named exports

**TypeScript hook return type pattern** (from `mobile/hooks/use-theme-color.ts`, lines 9-21):
```typescript
export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: keyof typeof Colors.light & keyof typeof Colors.dark
) {
  const theme = useColorScheme() ?? 'light';
  // ...
}
```
- Named function export (not `const arrow = ...`)
- Explicit parameter typing, implicit return type inferred

**Full implementation pattern** (from RESEARCH.md Pattern 1 — no codebase analog):
```typescript
// mobile/src/context/AuthContext.tsx
import * as SecureStore from 'expo-secure-store';
import * as SplashScreen from 'expo-splash-screen';
import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { router } from 'expo-router';
import { apiClient } from '@/src/api/client';

// CRITICAL: module scope — NOT inside component or useEffect
SplashScreen.preventAutoHideAsync();

const SESSION_KEY = 'ridetogether_session_token';

type AuthContextType = {
  token: string | null;
  signIn: (token: string) => void;
  signOut: () => void;
  isRestoring: boolean;  // included in context value but NOT re-exported via useSession
};

export const AuthContext = createContext<AuthContextType | null>(null);

// Public hook — exposes only D-03 surface: token, signIn, signOut
export function useSession(): Omit<AuthContextType, 'isRestoring'> {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useSession must be wrapped in a <SessionProvider />');
  const { isRestoring: _ignored, ...publicApi } = value;
  return publicApi;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const tokenRef = useRef<string | null>(null);

  // Effect 1: keep ref in sync with state (prevents stale closure in interceptors — D-10)
  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  // Effect 2: restore token from SecureStore on mount; hide splash when done (D-07)
  useEffect(() => {
    SecureStore.getItemAsync(SESSION_KEY)
      .then((stored) => {
        setToken(stored ?? null);
      })
      .finally(() => {
        setIsRestoring(false);
        SplashScreen.hideAsync();
      });
  }, []);

  const signIn = (newToken: string): void => {
    setToken(newToken);
    SecureStore.setItemAsync(SESSION_KEY, newToken);
  };

  const signOut = (): void => {
    setToken(null);
    SecureStore.deleteItemAsync(SESSION_KEY);
  };

  // Effect 3: register Axios interceptors; eject on unmount (D-08, D-09, D-10)
  useEffect(() => {
    const reqId = apiClient.interceptors.request.use((config) => {
      if (tokenRef.current) {
        config.headers.Authorization = `Bearer ${tokenRef.current}`;
      }
      return config;
    });

    const resId = apiClient.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          signOut();
          router.replace('/(auth)/login');
        }
        return Promise.reject(error);
      }
    );

    return () => {
      apiClient.interceptors.request.eject(reqId);
      apiClient.interceptors.response.eject(resId);
    };
  }, []); // empty deps — token read via tokenRef, signOut is stable

  return (
    <AuthContext.Provider value={{ token, signIn, signOut, isRestoring }}>
      {children}
    </AuthContext.Provider>
  );
}
```

**Key design decision — `isRestoring` exposure:** D-04 says `isRestoring` is internal to `SessionProvider` and not on the public `useSession()` hook. `app/index.tsx` still needs it (D-06). The pattern above includes `isRestoring` in the `AuthContext` value but strips it from `useSession()` via destructuring. `app/index.tsx` reads `AuthContext` directly (not via `useSession`) to access `isRestoring`. This satisfies both D-03 and D-06.

---

### `mobile/app/index.tsx` (component, request-response)

**Analog:** `mobile/app/(auth)/login.tsx` (closest screen component shell)

**Screen shell pattern** (from `mobile/app/(auth)/login.tsx`, lines 1-9):
```typescript
import { View, Text } from 'react-native';

export default function LoginScreen() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text>Login — Phase 2</Text>
    </View>
  );
}
```
- Default export function (Expo Router requires default export for route files)
- PascalCase function name matching screen purpose
- No named exports on route files

**Navigation guard pattern** (from RESEARCH.md Pattern 2 — no codebase analog):
```typescript
// mobile/app/index.tsx
import { useContext, useEffect } from 'react';
import { router } from 'expo-router';
import { AuthContext } from '@/src/context/AuthContext';

export default function Index() {
  // Consume AuthContext directly (not useSession) to access isRestoring
  const ctx = useContext(AuthContext);
  const isRestoring = ctx?.isRestoring ?? true;
  const token = ctx?.token ?? null;

  useEffect(() => {
    if (isRestoring) return;  // D-06: do not redirect while restore is in progress
    router.replace(token ? '/(tabs)' : '/(auth)/login');
  }, [isRestoring, token]);

  // Returns null while restoring — splash screen remains visible (D-06, AUTH-08)
  return null;
}
```

**Why `useContext(AuthContext)` not `useSession()`:** `useSession()` strips `isRestoring`. `index.tsx` needs `isRestoring` to gate redirects. Direct context consumption is the correct pattern here (documented as the resolution to RESEARCH.md Open Question 1).

**Why `router.replace()` in `useEffect` not component body:** Expo Router throws "cannot navigate before root layout mounts" if navigation fires synchronously. `useEffect` runs after render, guaranteeing the navigator is ready (RESEARCH.md Pitfall 2).

---

### `mobile/app/_layout.tsx` (config, request-response) — MODIFY

**Analog:** `mobile/app/_layout.tsx` itself (in-place modification)

**Current state** (lines 1-12):
```typescript
import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient();

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <Stack screenOptions={{ headerShown: false }} />
    </QueryClientProvider>
  );
}
```

**Modified pattern** (from RESEARCH.md Pattern 3):
```typescript
import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider } from '@/src/context/AuthContext';

const queryClient = new QueryClient();

export default function RootLayout() {
  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>
        <Stack screenOptions={{ headerShown: false }} />
      </QueryClientProvider>
    </SessionProvider>
  );
}
```

**Change:** Add `SessionProvider` import from `@/src/context/AuthContext` and wrap the existing `QueryClientProvider` tree. `SessionProvider` must be outermost (D-02) so that `app/index.tsx` and all screens can access the session. `QueryClientProvider` stays inside — queries may use the session token but the session does not depend on queries.

---

### `mobile/src/api/client.ts` (utility, request-response) — MODIFY

**Analog:** `mobile/src/api/client.ts` itself (in-place modification)

**Current state** (lines 1-16):
```typescript
import axios from 'axios';

// EXPO_PUBLIC_ prefix required for Expo to expose the var to the app bundle
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Token interceptor wired in Phase 2 (requires expo-secure-store)
// Response error interceptor (401 → logout) wired in Phase 2
```

**Change:** Remove the Phase 2 placeholder comments. The interceptors are registered in `SessionProvider` (D-08), NOT in this file. The `apiClient` export shape does not change — it remains a bare `axios` instance with no interceptors pre-registered. `client.ts` itself requires no functional change, only comment cleanup.

**Final state:**
```typescript
import axios from 'axios';

// EXPO_PUBLIC_ prefix required for Expo to expose the var to the app bundle
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});
// Interceptors are registered in SessionProvider (mobile/src/context/AuthContext.tsx)
```

---

## Shared Patterns

### Path Alias Convention
**Source:** `mobile/tsconfig.json` (paths config) and `mobile/hooks/use-theme-color.ts` (usage)
**Apply to:** All new files in `mobile/src/` and `mobile/app/`
```typescript
// tsconfig.json confirms: "@/*" maps to "./*" (relative to mobile/)
// Usage pattern:
import { apiClient } from '@/src/api/client';        // from mobile/src/api/client.ts
import { AuthContext } from '@/src/context/AuthContext'; // from mobile/src/context/AuthContext.tsx
import { SessionProvider } from '@/src/context/AuthContext';
```

### Named Export Convention for Non-Route Files
**Source:** `mobile/hooks/use-theme-color.ts`, `mobile/src/api/client.ts`
**Apply to:** `mobile/src/context/AuthContext.tsx`
```typescript
// Non-route files use named exports
export const apiClient = axios.create({ ... });    // client.ts
export function useThemeColor(...) { ... }         // use-theme-color.ts
export const AuthContext = createContext(...);     // AuthContext.tsx — follow same pattern
export function useSession() { ... }
export function SessionProvider(...) { ... }
```

### Default Export Convention for Route Files
**Source:** `mobile/app/(auth)/login.tsx`, `mobile/app/(tabs)/index.tsx`, `mobile/app/_layout.tsx`
**Apply to:** `mobile/app/index.tsx`
```typescript
// Route files (app/**/*.tsx) use default export — Expo Router requirement
export default function Index() { ... }
export default function RootLayout() { ... }
```

### TypeScript Strict Mode
**Source:** `mobile/tsconfig.json` (`"strict": true`)
**Apply to:** All new files
- No implicit `any` — use explicit `string | null` not just `string`
- `PropsWithChildren` for provider components instead of manual `{ children: React.ReactNode }`
- Null-check pattern: `ctx?.isRestoring ?? true` when consuming potentially-null context outside the guaranteed provider tree

---

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| `mobile/src/context/AuthContext.tsx` | provider | event-driven | No React context providers exist anywhere in the project; first context file |

The hook pattern (`useSession`, `useContext`) has a structural analog in `use-theme-color.ts` but that file has no state, no effects, and no SecureStore or Axios concerns — match quality is "imports only."

---

## Metadata

**Analog search scope:** `mobile/app/**`, `mobile/hooks/**`, `mobile/src/**`, `mobile/components/**`
**Files scanned:** 21 TypeScript/TSX files (all mobile project files, excluding node_modules)
**Pattern extraction date:** 2026-05-04
**Key constraint:** All four target files are net-new or in-place modifications with no close role+data-flow peer in the codebase. RESEARCH.md Pattern 1–3 are the authoritative implementation templates; codebase analogs establish only import style, export conventions, and TypeScript configuration.

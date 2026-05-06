# Phase 5: Mobile Login, Register & Logout Screens — Research

**Researched:** 2026-05-05
**Domain:** React Native form UI, inline validation, Expo Router Stack layout, JWT client-side decode
**Confidence:** HIGH

---

## Summary

Phase 5 replaces three stub screens with real implementations using the session layer established in Phase 4. The architecture is already wired: `useSession()` exposes `signIn`/`signOut`, `apiClient` handles all HTTP with Bearer injection, and `app/index.tsx` redirects automatically when the token changes. This phase's only job is to build the UI layer on top.

The mobile project already has `react-hook-form` and `zod` installed. These are the correct tools for submit-only validation with inline errors. A single missing dependency must be added: `jwt-decode@4.0.0` for the profile screen. No architectural decisions remain open — all were locked in the CONTEXT.md discussion.

The critical implementation detail to get right is the response field name: the backend returns `{ token: string }`, not `{ access_token: string }`. The CONTEXT.md mentions `access_token` but the actual AuthService and e2e tests confirm `token` is the correct field. Every `signIn()` call must read `response.data.token`.

**Primary recommendation:** Use react-hook-form + zodResolver for both auth screens. Handle backend errors with `setError('root', ...)` for field-agnostic errors and `setError('email', ...)` for duplicate-email conflicts. Do not call `router.replace` after `signIn()` — `app/index.tsx` handles that automatically.

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Validation runs on submit only — no real-time feedback while typing.
- **D-02:** Errors display inline, directly below the field that caused them (small red text). Not a top banner.
- **D-03:** Backend errors (wrong password, duplicate email) display inline below the relevant field (or below the submit button if field-agnostic). No toast, no alert dialog.
- **D-04:** Login and Register are separate screens. Login is the default auth screen (`/(auth)/login`). Register is reached via a "Don't have an account? Register →" text link. Register has a "Already have an account? ← Back" link.
- **D-05:** Add `(auth)/_layout.tsx` with `<Stack screenOptions={{ headerShown: false }} />`.
- **D-06:** After `signIn(token)`, do NOT call `router.replace` — `app/index.tsx` handles routing automatically once the token is set in AuthContext.
- **D-07:** While the API call is in-flight: disable all fields and the submit button. Replace button content with an `ActivityIndicator` spinner. No text change.
- **D-08:** Track loading with a local `useState<boolean>` (`isLoading`) inside each screen. Set true before the API call, false in the finally block.
- **D-09:** Logout lives in the profile tab (`/(tabs)/profile.tsx`). Replace stub with: user's email address + a "Log Out" button. No other profile content in Phase 5.
- **D-10:** Get the user's email by decoding the JWT client-side: `const { email } = jwtDecode<{ email: string }>(token!)`. No API call to GET /auth/me.
- **D-11:** `jwt-decode` must be added as a dependency (`npm install jwt-decode` in `/mobile`).

### Claude's Discretion
None specified — all decisions locked.

### Deferred Ideas (OUT OF SCOPE)
None from discussion.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| AUTH-07 | User can log out (clears stored token and returns to auth stack) | `signOut()` from `useSession()` clears SecureStore + state; `app/index.tsx` redirects to `/(auth)/login` automatically |
| AUTH-01 | User can register with email and password | POST /auth/register → `{ token: string }` → `signIn(token)` |
| AUTH-02 | User can log in with email and password | POST /auth/login → `{ token: string }` → `signIn(token)` |
</phase_requirements>

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Form rendering + field validation | React Native screen (client) | — | UI-only concern; validation runs client-side before API call |
| Submit-time schema validation | react-hook-form + zod (client) | — | Already installed; runs in JS before network request |
| Backend error display | React Native screen (client) | — | `setError()` maps API response to inline field messages |
| API call (register/login) | apiClient (Axios) | NestJS backend | Screen calls apiClient; SessionProvider interceptors add auth header |
| Session persistence after login | AuthContext.signIn() | SecureStore | Phase 4 built this; screens only call `signIn(token)` |
| Navigation after login | app/index.tsx | — | Automatic via token state change in AuthContext; screens do NOT navigate |
| JWT email decode | Screen component (client) | — | jwt-decode runs in the profile component; no server round-trip |
| Logout | AuthContext.signOut() | SecureStore | Phase 4 built this; profile screen calls `signOut()` |

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| react-hook-form | ^7.72.1 (installed) | Form state, submit handling, setError | Already in package.json; industry standard for RN forms |
| @hookform/resolvers | ^5.2.2 (installed) | zodResolver adapter | Bridges zod schema to react-hook-form |
| zod | ^4.3.6 (installed) | Schema declaration + type inference | Already in package.json; validates email format + min length |
| jwt-decode | 4.0.0 (NOT installed) | Client-side JWT payload decode | Lightweight, no verification needed for display-only use |

[VERIFIED: npm registry — jwt-decode@4.0.0 is current latest]
[VERIFIED: mobile/package.json — react-hook-form, @hookform/resolvers, zod already installed]

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| ActivityIndicator | React Native built-in | Loading spinner in button | During API in-flight state (D-07) |
| Pressable / TouchableOpacity | React Native built-in | Tappable text links between screens | "Register →" and "← Back" nav links |
| useRouter | expo-router | Navigate between auth screens | `router.push('/(auth)/register')` and `router.back()` |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| react-hook-form | Manual useState per field | More boilerplate, no built-in setError, already installed so no reason |
| zod | Manual validation functions | Less declarative, already installed |
| jwt-decode | GET /auth/me API call | Network round-trip unnecessary when payload already contains email |

**Installation (only missing dependency):**
```bash
cd /Users/daviddemeter/sapi/RideTogether/mobile && npm install jwt-decode
```

[VERIFIED: npm registry — jwt-decode@4.0.0 is the current latest release]

---

## Architecture Patterns

### System Architecture Diagram

```
User taps Submit
      ↓
react-hook-form handleSubmit()
      ↓
zod schema validation (client-side, submit-only)
      ├─── INVALID → setError per field → inline error text renders below field
      └─── VALID → isLoading = true → fields + button disabled → spinner shows
                          ↓
               apiClient.post('/auth/register' | '/auth/login')
                          ↓
              ┌─── HTTP 2xx → response.data.token → signIn(token)
              │                                           ↓
              │                              AuthContext token state updates
              │                                           ↓
              │                              app/index.tsx useEffect fires
              │                                           ↓
              │                              router.replace('/(tabs)')
              │
              └─── HTTP error (409/401/500)
                          ↓
              map status code to error message
                          ↓
              setError('root') or setError('email')
                          ↓
              inline error renders below field or submit button
                          ↓ (finally block)
              isLoading = false → fields re-enabled

Profile screen:
  useSession() → token → jwtDecode<{ email: string }>(token!) → email displayed
  "Log Out" tap → signOut() → AuthContext clears token → app/index.tsx redirects
```

### Recommended Project Structure
```
mobile/app/
├── (auth)/
│   ├── _layout.tsx      # NEW — Stack with headerShown: false
│   ├── login.tsx        # REPLACE stub — email/password form
│   └── register.tsx     # REPLACE stub — email/password form
├── (tabs)/
│   ├── _layout.tsx      # existing — no changes
│   ├── index.tsx        # existing — no changes
│   └── profile.tsx      # REPLACE stub — email display + logout
└── index.tsx            # existing — no changes
```

### Pattern 1: Submit-only form with inline errors (react-hook-form + zod)

```typescript
// Source: https://github.com/react-hook-form/resolvers/blob/master/README.md
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginScreen() {
  const [isLoading, setIsLoading] = useState(false);
  const { signIn } = useSession();
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    try {
      const response = await apiClient.post('/auth/login', data);
      signIn(response.data.token);   // NOTE: field is 'token', not 'access_token'
      // D-06: do NOT call router.replace — app/index.tsx handles it
    } catch (err: any) {
      const status = err.response?.status;
      if (status === 401) {
        setError('root', { message: 'Incorrect email or password' });
      } else {
        setError('root', { message: 'Something went wrong. Try again.' });
      }
    } finally {
      setIsLoading(false);
    }
  };
  // ...
}
```

[VERIFIED: react-hook-form Context7 docs — setError, handleSubmit, Controller patterns]

### Pattern 2: Controller for React Native TextInput

react-hook-form's `register()` is web-only (uses ref callbacks). For React Native TextInput, use `Controller`:

```typescript
// Source: https://context7.com/react-hook-form/react-hook-form/llms.txt
import { Controller } from 'react-hook-form';
import { TextInput, Text, View } from 'react-native';

<Controller
  control={control}
  name="email"
  render={({ field: { onChange, onBlur, value } }) => (
    <View>
      <TextInput
        value={value}
        onChangeText={onChange}
        onBlur={onBlur}
        autoCapitalize="none"
        keyboardType="email-address"
        editable={!isLoading}
      />
      {errors.email && (
        <Text style={{ color: 'red', fontSize: 12 }}>{errors.email.message}</Text>
      )}
    </View>
  )}
/>
```

[VERIFIED: react-hook-form Context7 docs — Controller is the correct RN pattern; register() is web-only]

### Pattern 3: Backend error → inline error (setError)

```typescript
// Source: react-hook-form setError API
// For field-specific backend errors:
setError('email', { type: 'manual', message: 'Email already registered' });

// For field-agnostic backend errors (wrong password, server error):
setError('root', { type: 'manual', message: 'Incorrect email or password' });

// Display root error below the submit button:
{errors.root && (
  <Text style={{ color: 'red', fontSize: 12 }}>{errors.root.message}</Text>
)}
```

[VERIFIED: react-hook-form Context7 docs — setError('root') is the standard pattern for form-level server errors]

### Pattern 4: (auth)/_layout.tsx

```typescript
// Source: matches pattern in mobile/app/_layout.tsx (existing codebase)
import { Stack } from 'expo-router';

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
```

[VERIFIED: mobile/app/_layout.tsx already uses this exact Stack pattern; codebase grep]

### Pattern 5: jwt-decode v4 named export API

```typescript
// Source: jwt-decode v4.0.0 npm registry — breaking change from v3
// v4 exports named function, no default export
import { jwtDecode } from 'jwt-decode';

// In profile component:
const { token } = useSession();
const { email } = jwtDecode<{ email: string }>(token!);
```

JWT payload from AuthService contains: `{ sub: string, email: string }` — confirmed by reading `auth.service.ts`.

[VERIFIED: npm view jwt-decode exports — ESM named export only in v4]
[VERIFIED: backend/src/auth/auth.service.ts — JWT sign payload is `{ sub, email }`]

### Pattern 6: Disable fields + spinner during loading (D-07, D-08)

```typescript
// Disable button and show spinner:
<Pressable
  onPress={handleSubmit(onSubmit)}
  disabled={isLoading}
  style={{ opacity: isLoading ? 0.6 : 1 }}
>
  {isLoading ? <ActivityIndicator color="white" /> : <Text>Log In</Text>}
</Pressable>
```

[ASSUMED — standard React Native pattern; no library-specific docs needed]

### Anti-Patterns to Avoid

- **register() on TextInput:** `{...register('email')}` won't work in React Native — RN TextInput uses `onChangeText`, not `onChange`. Use `Controller` instead.
- **router.replace after signIn:** Do not call `router.replace('/(tabs)')` after `signIn()`. Violates D-06. The `app/index.tsx` `useEffect` fires automatically when `token` state changes.
- **alert() or Toast for errors:** D-03 requires inline text only — no dialog boxes.
- **access_token field:** The backend returns `{ token: string }`, not `{ access_token: string }`. Using `response.data.access_token` will give `undefined`.
- **Default jwt-decode import:** v4 removed the default export. `import jwtDecode from 'jwt-decode'` will fail at runtime. Must use `import { jwtDecode } from 'jwt-decode'`.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Submit-only validation | Manual `useState` error objects per field | react-hook-form + zodResolver | Already installed; handles validation, dirty state, setError uniformly |
| Email format validation | Custom regex function | `z.string().email()` | Handles all RFC-compliant edge cases |
| Form-level server error display | Custom error state variable | `setError('root', ...)` → `errors.root.message` | Built into react-hook-form; resets on next submit automatically |
| JWT payload decoding | Manual base64 decode + JSON.parse | `jwtDecode()` from jwt-decode | Handles URL-safe base64 variants and edge cases |

**Key insight:** React Hook Form's `setError` is the correct integration point for backend errors — it plugs directly into the same `errors` object used by zod, so the rendering code is identical for client and server errors.

---

## Runtime State Inventory

> Not applicable — this is a greenfield UI phase. No renaming, no data migration. Skip.

---

## Common Pitfalls

### Pitfall 1: `register()` does not work with React Native TextInput
**What goes wrong:** Spreading `{...register('email')}` onto a `<TextInput>` fails silently or with a type error because RN TextInput uses `onChangeText` and `value`, not the web `onChange` + `ref` pattern react-hook-form expects.
**Why it happens:** react-hook-form's `register()` is designed for HTML inputs that implement the DOM interface.
**How to avoid:** Always use `<Controller control={control} name="..." render={...} />` for every field in React Native.
**Warning signs:** Fields appear but values remain empty on submit; no TypeScript error from the spread itself.

### Pitfall 2: Calling `router.replace` after `signIn()`
**What goes wrong:** Calling `router.replace('/(tabs)')` inside the login screen's submit handler causes a double-navigation. The `app/index.tsx` useEffect also fires when token changes, resulting in two concurrent replace calls.
**Why it happens:** `app/index.tsx` watches `token` state — when `signIn()` sets it, the redirect fires automatically.
**How to avoid:** After `signIn(response.data.token)`, do nothing — no navigation call. This is D-06.
**Warning signs:** App navigates correctly but flickers, or you see "navigate before mounting" warnings in the console.

### Pitfall 3: Reading `response.data.access_token` instead of `response.data.token`
**What goes wrong:** `signIn(undefined)` is called, which stores `undefined` in SecureStore, which serializes to the string `"undefined"`, which then gets decoded by jwt-decode and throws.
**Why it happens:** The CONTEXT.md mentions `access_token` but the actual backend AuthService (Phase 3) returns `{ token: string }`, confirmed by `auth.service.ts` and `auth.e2e-spec.ts`.
**How to avoid:** Use `response.data.token` everywhere.
**Warning signs:** Profile screen shows a decode error or crashes; user is not redirected after login.

### Pitfall 4: jwt-decode default import in v4
**What goes wrong:** `import jwtDecode from 'jwt-decode'` compiles but throws `jwtDecode is not a function` at runtime.
**Why it happens:** jwt-decode v4.0.0 removed the default export — it only exports the named `jwtDecode` function.
**How to avoid:** `import { jwtDecode } from 'jwt-decode'`
**Warning signs:** TypeScript may not catch this if `allowSyntheticDefaultImports` is enabled; only fails at runtime.

### Pitfall 5: `errors.root` not cleared on new submit attempt
**What goes wrong:** User sees a stale "Incorrect password" error from a previous attempt even after correcting and resubmitting.
**Why it happens:** Misplaced `setError('root')` calls that don't clear on new submit.
**How to avoid:** react-hook-form clears errors automatically when `handleSubmit` re-runs — as long as you use `setError` from the form and don't store backend errors in separate state.
**Warning signs:** Old error messages persist across submit attempts.

---

## Code Examples

### Login screen skeleton (verified patterns combined)

```typescript
// mobile/app/(auth)/login.tsx
import { useState } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { router } from 'expo-router';
import { useSession } from '@/src/context/AuthContext';
import { apiClient } from '@/src/api/client';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});
type LoginForm = z.infer<typeof loginSchema>;

export default function LoginScreen() {
  const [isLoading, setIsLoading] = useState(false);
  const { signIn } = useSession();
  const { control, handleSubmit, setError, formState: { errors } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    try {
      const res = await apiClient.post<{ token: string }>('/auth/login', data);
      signIn(res.data.token); // D-06: no router.replace — app/index.tsx handles redirect
    } catch (err: any) {
      const status = err.response?.status;
      if (status === 401) {
        setError('root', { message: 'Incorrect email or password' });
      } else {
        setError('root', { message: 'Something went wrong. Please try again.' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <View>
            <TextInput
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="Email"
              autoCapitalize="none"
              keyboardType="email-address"
              editable={!isLoading}
            />
            {errors.email && <Text style={{ color: 'red', fontSize: 12 }}>{errors.email.message}</Text>}
          </View>
        )}
      />
      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <View>
            <TextInput
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="Password"
              secureTextEntry
              editable={!isLoading}
            />
            {errors.password && <Text style={{ color: 'red', fontSize: 12 }}>{errors.password.message}</Text>}
          </View>
        )}
      />
      {errors.root && <Text style={{ color: 'red', fontSize: 12 }}>{errors.root.message}</Text>}
      <Pressable onPress={handleSubmit(onSubmit)} disabled={isLoading}>
        {isLoading ? <ActivityIndicator /> : <Text>Log In</Text>}
      </Pressable>
      <Pressable onPress={() => router.push('/(auth)/register')}>
        <Text>Don't have an account? Register →</Text>
      </Pressable>
    </View>
  );
}
```

[Sources: react-hook-form Context7 docs, zod resolver README, verified against mobile/app/_layout.tsx patterns]

### Profile screen skeleton

```typescript
// mobile/app/(tabs)/profile.tsx
import { View, Text, Pressable } from 'react-native';
import { jwtDecode } from 'jwt-decode';  // D-11: named export, v4
import { useSession } from '@/src/context/AuthContext';

export default function ProfileScreen() {
  const { token, signOut } = useSession();
  const { email } = jwtDecode<{ email: string }>(token!);  // D-10

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text>{email}</Text>
      <Pressable onPress={signOut}>
        <Text>Log Out</Text>
      </Pressable>
    </View>
  );
}
```

[VERIFIED: backend/src/auth/auth.service.ts — JWT payload contains `email` field]
[VERIFIED: npm view jwt-decode — v4 named export `jwtDecode`]

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| jwt-decode default import | Named export `{ jwtDecode }` | v4.0.0 (2023) | Import must use destructuring |
| react-hook-form `register()` for all inputs | `Controller` for React Native | Stable pattern, documented since v7 | Always use Controller in RN |

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| react-hook-form | Form management | ✓ | ^7.72.1 | — |
| @hookform/resolvers | zodResolver | ✓ | ^5.2.2 | — |
| zod | Schema validation | ✓ | ^4.3.6 | — |
| jwt-decode | Profile email decode | ✗ | not installed | No fallback — must install |
| expo-router | Navigation between auth screens | ✓ | ~6.0.23 | — |

[VERIFIED: mobile/package.json]
[VERIFIED: npm view jwt-decode version → 4.0.0]

**Missing dependencies with no fallback:**
- `jwt-decode` — required by D-10/D-11; Wave 0 task must run `npm install jwt-decode` in `/mobile`

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | None installed — no jest config in mobile/package.json |
| Config file | none |
| Quick run command | N/A |
| Full suite command | N/A |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AUTH-07 | Logout clears token and returns to login screen | manual-only | N/A — no mobile test framework | N/A |
| AUTH-01 | Register with email/password lands on tabs | manual-only | N/A | N/A |
| AUTH-02 | Login with credentials lands on tabs | manual-only | N/A | N/A |

**Manual-only justification:** The mobile project has no Jest or testing-library setup (confirmed by grep of mobile/package.json and mobile/ directory). All 5 success criteria from the ROADMAP are verified manually via Expo dev client against the live backend.

### Sampling Rate
- **Per task commit:** TypeScript compile check — `npx tsc --noEmit` from `/mobile`
- **Per wave merge:** Visual smoke test on device/simulator
- **Phase gate:** All 5 ROADMAP success criteria manually verified before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] Install jwt-decode: `cd mobile && npm install jwt-decode`

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | Credentials sent over HTTPS only; apiClient uses EXPO_PUBLIC_API_URL |
| V3 Session Management | yes | signOut() clears SecureStore (Phase 4); no token in component state beyond AuthContext |
| V4 Access Control | no | No role-based access in Phase 5 screens |
| V5 Input Validation | yes | zod schema on email (z.string().email()) and password (z.string().min(6)) |
| V6 Cryptography | no | No crypto operations in UI screens; JWT is opaque; decode is display-only |

### Known Threat Patterns for React Native auth screens

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Token visible in error logs | Information Disclosure | Don't log `response.data.token`; Axios errors don't include response body by default |
| Email enumeration via error messages | Information Disclosure | Backend returns 401 for both "wrong password" and "no account" — use same frontend message "Incorrect email or password" |
| Password visible in TextInput | Information Disclosure | `secureTextEntry={true}` on password field |
| JWT decode of null token on profile | Elevation of Privilege | Profile screen should only mount when token !== null (guaranteed by `/(tabs)` route being behind index.tsx guard) |

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `router.push('/(auth)/register')` works for login → register navigation | Code Examples | If Expo Router requires different syntax for group routes, navigation will fail; verify against expo-router docs or test |
| A2 | Profile screen renders only when `token !== null` (guaranteed by routing guard) | Security Domain | If profile screen mounts with null token, `jwtDecode(token!)` throws; add null guard if uncertain |

---

## Open Questions

1. **Register screen error: 409 Conflict field mapping**
   - What we know: Backend returns HTTP 409 with message `"Email already registered"` from `ConflictException` (verified in `auth.service.ts`)
   - What's unclear: Whether to `setError('email', ...)` or `setError('root', ...)` for 409
   - Recommendation: Use `setError('email', { message: 'Email already registered' })` — it is a field-specific error and placing it below the email field is more precise

2. **`router.push` vs `router.navigate` for login → register**
   - What we know: Expo Router ~6.0.23 is installed; `router.push` and `router.navigate` both exist
   - What's unclear: Whether `push` adds to the stack (creating a back button) or `navigate` is preferred
   - Recommendation: Use `router.push('/(auth)/register')` — creates a natural back-stack so "← Back" via `router.back()` works on register screen

---

## Sources

### Primary (HIGH confidence)
- `mobile/package.json` — dependency versions confirmed
- `mobile/src/context/AuthContext.tsx` — useSession API, signIn/signOut signatures
- `mobile/app/index.tsx` — auto-redirect behavior confirmed (no manual router.replace needed)
- `backend/src/auth/auth.service.ts` — response field is `token` (not `access_token`); JWT payload is `{ sub, email }`
- `backend/src/auth/auth.controller.ts` — endpoint paths: POST /auth/register, POST /auth/login
- `backend/test/auth.e2e-spec.ts` — confirms `response.body.token` field name
- react-hook-form Context7 docs — Controller, handleSubmit, setError patterns
- @hookform/resolvers README — zodResolver usage

### Secondary (MEDIUM confidence)
- npm registry — jwt-decode@4.0.0 is current latest; named export confirmed via `npm view jwt-decode exports`
- WebSearch — jwt-decode v4 breaking change (default → named export) cross-verified with npm registry

### Tertiary (LOW confidence)
- None

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all packages verified in mobile/package.json or npm registry
- Architecture: HIGH — existing code (AuthContext, index.tsx) fully read and understood
- Pitfalls: HIGH for react-hook-form/RN pattern and token field name (verified against source); MEDIUM for router.push behavior (assumed)
- Backend error shapes: HIGH — verified directly from auth.service.ts

**Research date:** 2026-05-05
**Valid until:** 2026-06-05 (stable libraries — react-hook-form, zod, jwt-decode are mature)

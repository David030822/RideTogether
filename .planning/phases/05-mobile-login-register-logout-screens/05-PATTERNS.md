# Phase 5: Mobile Login, Register & Logout Screens — Pattern Map

**Mapped:** 2026-05-05
**Files analyzed:** 4 (1 new, 3 stubs-to-replace)
**Analogs found:** 4 / 4

---

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `mobile/app/(auth)/_layout.tsx` | config/layout | request-response | `mobile/app/_layout.tsx` | exact — same Stack with headerShown: false |
| `mobile/app/(auth)/login.tsx` | component/screen | request-response | `mobile/src/context/AuthContext.tsx` + `mobile/app/index.tsx` | role-match — same session hooks and apiClient |
| `mobile/app/(auth)/register.tsx` | component/screen | request-response | `mobile/app/(auth)/login.tsx` (post-Phase 5) | exact — identical form shape, different endpoint + error mapping |
| `mobile/app/(tabs)/profile.tsx` | component/screen | request-response | `mobile/app/index.tsx` | role-match — same useContext(AuthContext)/useSession() pattern |

---

## Pattern Assignments

### `mobile/app/(auth)/_layout.tsx` (config/layout)

**Analog:** `mobile/app/_layout.tsx`

**Full pattern** (lines 1–15 of `mobile/app/_layout.tsx`):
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

**What to copy:** The `<Stack screenOptions={{ headerShown: false }} />` line. The auth layout is a simpler version — no providers needed, just the bare Stack:
```typescript
import { Stack } from 'expo-router';

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
```

---

### `mobile/app/(auth)/login.tsx` (component/screen, request-response)

**Analog sources (two files compose this pattern):**
- `mobile/src/context/AuthContext.tsx` — useSession hook, signIn API
- `mobile/src/api/client.ts` — apiClient import
- `mobile/app/index.tsx` — confirms no router.replace after signIn

**Import pattern** — copy from `mobile/src/context/AuthContext.tsx` (lines 1–6) and `mobile/src/api/client.ts` (line 6):
```typescript
import { useState } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { router } from 'expo-router';
import { useSession } from '@/src/context/AuthContext';
import { apiClient } from '@/src/api/client';
```

**Session hook pattern** (`mobile/src/context/AuthContext.tsx`, lines 27–32):
```typescript
// Public hook returns { token, signIn, signOut }
export function useSession(): Omit<AuthContextType, 'isRestoring'> {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useSession must be wrapped in a <SessionProvider />');
  const { isRestoring: _ignored, ...publicApi } = value;
  return publicApi;
}
```
Usage in screen: `const { signIn } = useSession();`

**signIn pattern** (`mobile/src/context/AuthContext.tsx`, lines 59–63):
```typescript
const signIn = (newToken: string): void => {
  setToken(newToken);
  SecureStore.setItemAsync(SESSION_KEY, newToken);
};
```
Screens call `signIn(response.data.token)` — field is `token`, NOT `access_token`.

**No-navigate pattern** (`mobile/app/index.tsx`, lines 12–17):
```typescript
useEffect(() => {
  if (isRestoring) return;
  router.replace(token ? '/(tabs)' : '/(auth)/login');
}, [isRestoring, token]);
```
After `signIn()`, do NOT call `router.replace` in the screen — index.tsx fires automatically.

**Core form pattern** (react-hook-form + zod, submit-only, no real-time validation):
```typescript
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
      signIn(res.data.token); // 'token' not 'access_token'
      // D-06: no router.replace — app/index.tsx handles redirect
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
}
```

**Controller (TextInput) pattern** — required for React Native; `register()` is web-only:
```typescript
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
      {errors.email && (
        <Text style={{ color: 'red', fontSize: 12 }}>{errors.email.message}</Text>
      )}
    </View>
  )}
/>
```

**Loading state + button pattern** (D-07, D-08):
```typescript
<Pressable
  onPress={handleSubmit(onSubmit)}
  disabled={isLoading}
  style={{ opacity: isLoading ? 0.6 : 1 }}
>
  {isLoading ? <ActivityIndicator color="white" /> : <Text>Log In</Text>}
</Pressable>
```

**Root error display pattern** (backend errors, field-agnostic):
```typescript
{errors.root && (
  <Text style={{ color: 'red', fontSize: 12 }}>{errors.root.message}</Text>
)}
```

**Navigation link pattern** (no Stack header, text link instead):
```typescript
<Pressable onPress={() => router.push('/(auth)/register')}>
  <Text>Don't have an account? Register →</Text>
</Pressable>
```

---

### `mobile/app/(auth)/register.tsx` (component/screen, request-response)

**Analog:** `mobile/app/(auth)/login.tsx` (post-Phase 5 implementation)

Register is structurally identical to login. Differences only:

| Property | Login | Register |
|----------|-------|----------|
| Endpoint | POST /auth/login | POST /auth/register |
| Schema | loginSchema | registerSchema (same fields) |
| 401 error | `setError('root', { message: 'Incorrect email or password' })` | n/a |
| 409 error | n/a | `setError('email', { message: 'Email already registered' })` |
| Nav link | `router.push('/(auth)/register')` | `router.back()` |
| Link text | "Don't have an account? Register →" | "Already have an account? ← Back" |

**409 conflict error pattern** (field-specific backend error):
```typescript
} catch (err: any) {
  const status = err.response?.status;
  if (status === 409) {
    setError('email', { message: 'Email already registered' });
  } else {
    setError('root', { message: 'Something went wrong. Please try again.' });
  }
} finally {
  setIsLoading(false);
}
```

**Back link pattern**:
```typescript
<Pressable onPress={() => router.back()}>
  <Text>Already have an account? ← Back</Text>
</Pressable>
```

All other patterns (useForm, Controller, isLoading, ActivityIndicator, signIn call) are identical to login.tsx — copy verbatim, changing only schema name, endpoint path, and error mapping.

---

### `mobile/app/(tabs)/profile.tsx` (component/screen, request-response)

**Analog:** `mobile/app/index.tsx` — AuthContext consumption pattern

**AuthContext direct read pattern** (`mobile/app/index.tsx`, lines 1–9):
```typescript
import { useContext, useEffect } from 'react';
import { router } from 'expo-router';
import { AuthContext } from '@/src/context/AuthContext';

export default function Index() {
  const ctx = useContext(AuthContext);
  const token = ctx?.token ?? null;
  // ...
}
```

**Profile uses useSession() instead** (simpler — no isRestoring needed):
```typescript
import { View, Text, Pressable } from 'react-native';
import { jwtDecode } from 'jwt-decode';       // D-11: named export, v4 only
import { useSession } from '@/src/context/AuthContext';

export default function ProfileScreen() {
  const { token, signOut } = useSession();
  const { email } = jwtDecode<{ email: string }>(token!);  // D-10
  // token is guaranteed non-null here — tabs route only mounts when token exists (index.tsx guard)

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

**signOut pattern** (`mobile/src/context/AuthContext.tsx`, lines 65–68):
```typescript
const signOut = (): void => {
  setToken(null);
  SecureStore.deleteItemAsync(SESSION_KEY);
};
```
After `signOut()`, index.tsx fires automatically and routes to `/(auth)/login`. No manual navigation needed in profile.

**JWT payload shape** (confirmed from `backend/src/auth/auth.service.ts`):
JWT payload is `{ sub: string, email: string }`. Decode with `jwtDecode<{ email: string }>(token!)`.

**Critical import note:** jwt-decode v4 uses named export only:
```typescript
import { jwtDecode } from 'jwt-decode';   // CORRECT (v4)
// import jwtDecode from 'jwt-decode';    // WRONG — no default export in v4
```

---

## Shared Patterns

### Session Hook Usage
**Source:** `mobile/src/context/AuthContext.tsx` (lines 27–32)
**Apply to:** login.tsx, register.tsx, profile.tsx

All three screens use `useSession()` from `@/src/context/AuthContext`. Login and register destructure `{ signIn }`. Profile destructures `{ token, signOut }`.

```typescript
import { useSession } from '@/src/context/AuthContext';
const { signIn } = useSession();       // login, register
const { token, signOut } = useSession(); // profile
```

### apiClient HTTP calls
**Source:** `mobile/src/api/client.ts` (lines 1–12)
**Apply to:** login.tsx, register.tsx

```typescript
import { apiClient } from '@/src/api/client';

// POST returns { token: string } — field name is 'token', NOT 'access_token'
const res = await apiClient.post<{ token: string }>('/auth/login', data);
signIn(res.data.token);
```

### Inline error display (red text below field)
**Source:** React Native Text + react-hook-form errors object
**Apply to:** login.tsx, register.tsx (all error types)

```typescript
// Field errors (zod validation):
{errors.email && <Text style={{ color: 'red', fontSize: 12 }}>{errors.email.message}</Text>}
{errors.password && <Text style={{ color: 'red', fontSize: 12 }}>{errors.password.message}</Text>}

// Root/form-level errors (backend errors):
{errors.root && <Text style={{ color: 'red', fontSize: 12 }}>{errors.root.message}</Text>}
```

No toast, no alert dialog — inline text only (D-02, D-03).

### isLoading state lifecycle
**Source:** React useState pattern (D-07, D-08)
**Apply to:** login.tsx, register.tsx

```typescript
const [isLoading, setIsLoading] = useState(false);

const onSubmit = async (data: FormType) => {
  setIsLoading(true);      // set before API call
  try {
    // ... API call
  } catch (err) {
    // ... setError calls
  } finally {
    setIsLoading(false);   // always reset in finally
  }
};
```

### No navigation after signIn/signOut
**Source:** `mobile/app/index.tsx` (lines 12–17)
**Apply to:** login.tsx, register.tsx, profile.tsx

After `signIn(token)` or `signOut()`, do NOT call `router.replace` or any navigation. The `app/index.tsx` useEffect watches `token` state and fires automatically.

### Path alias convention
**Source:** `mobile/app/_layout.tsx` (line 3) and `mobile/src/context/AuthContext.tsx` (lines 1–5)
**Apply to:** All new files

```typescript
import { useSession } from '@/src/context/AuthContext';  // @/ alias for mobile/
import { apiClient } from '@/src/api/client';
```

---

## No Analog Found

All 4 files have usable analogs in the codebase. No files require falling back to RESEARCH.md patterns exclusively.

However, one pattern has **no codebase precedent** and must follow RESEARCH.md:
- `react-hook-form` + `zodResolver` + `Controller` for form fields — no existing screen in `mobile/` uses this pattern yet. Follow RESEARCH.md Pattern 1–3 exactly.

---

## Pre-Implementation Checklist

One task must run before any screen implementation:

```bash
cd /Users/daviddemeter/sapi/RideTogether/mobile && npm install jwt-decode
```

`jwt-decode` is not in `mobile/package.json` (confirmed). profile.tsx will fail to import without it.

---

## Metadata

**Analog search scope:** `mobile/app/`, `mobile/src/`
**Files read:** 9 (all mobile app files + api client)
**Pattern extraction date:** 2026-05-05

---
phase: 05-mobile-login-register-logout-screens
reviewed: 2026-05-05T00:00:00Z
depth: standard
files_reviewed: 5
files_reviewed_list:
  - mobile/app/(auth)/_layout.tsx
  - mobile/app/(auth)/login.tsx
  - mobile/app/(auth)/register.tsx
  - mobile/app/(tabs)/profile.tsx
  - mobile/package.json
findings:
  critical: 3
  warning: 4
  info: 2
  total: 9
status: issues_found
---

# Phase 05: Code Review Report

**Reviewed:** 2026-05-05
**Depth:** standard
**Files Reviewed:** 5
**Status:** issues_found

## Summary

Reviewed the mobile auth screens (login, register, profile/logout), the auth layout, and package.json. The overall structure is sound — form validation, error handling paths, SecureStore persistence, and the splash-screen-gating pattern are all present. However, three blockers were found: the registration screen omits the `name` field required by the data model, an Axios 401 interceptor fires on failed login requests before the error-display code can run, and SecureStore writes are fire-and-forget meaning persistence failures are silently swallowed. Four additional warnings cover an unsafe router.back() call, unvalidated JWT claim access, an unused `any` cast, and a missing iOS `textContentType` on password inputs.

---

## Critical Issues

### CR-01: Register screen omits `name` field — backend call will fail or silently drop user name

**File:** `mobile/app/(auth)/register.tsx:10-13`
**Issue:** The `registerSchema` and `RegisterForm` only collect `email` and `password`. The project data model (`CLAUDE.md`) defines `User { _id, email, password (hashed), name }`. If the backend's `POST /auth/register` requires `name`, every registration call will fail with a 4xx error. If the backend makes `name` optional and accepts the call, every user is silently created with no name, breaking the profile display and any feature that relies on it. Either way this is incorrect behavior.
**Fix:** Add `name` to the schema and form, and add a corresponding input field:
```typescript
const registerSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});
type RegisterForm = z.infer<typeof registerSchema>;
```
Add a `Controller`-wrapped `TextInput` for `name` above the email field, with `autoCapitalize="words"` and `textContentType="name"`.

---

### CR-02: 401 interceptor triggers on failed login, racing the inline error display

**File:** `mobile/src/context/AuthContext.tsx:80-88` (cross-referenced from `mobile/app/(auth)/login.tsx:35-41`)
**Issue:** The Axios response interceptor unconditionally handles every 401 response by calling `signOut()` and `router.replace('/(auth)/login')`. The login request itself returns a 401 when credentials are wrong. This means:
1. The interceptor fires and calls `router.replace('/(auth)/login')` — potentially remounting the `LoginScreen`.
2. Then the `catch` block in `onSubmit` attempts `setError('root', ...)` on a component that may have been unmounted or reset.
The inline "Incorrect email or password" error message will either not appear or cause a React "state update on unmounted component" warning. The user sees a silent navigation instead of an error.
**Fix:** Exempt auth endpoints from the 401 auto-signout logic, or exclude requests that are themselves login/register calls:
```typescript
(error) => {
  const url = error.config?.url ?? '';
  const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register');
  if (error.response?.status === 401 && !isAuthEndpoint) {
    signOut();
    router.replace('/(auth)/login');
  }
  return Promise.reject(error);
},
```

---

### CR-03: SecureStore writes are fire-and-forget — token persistence failures are silently swallowed

**File:** `mobile/src/context/AuthContext.tsx:62, 67`
**Issue:** `SecureStore.setItemAsync(SESSION_KEY, newToken)` in `signIn` and `SecureStore.deleteItemAsync(SESSION_KEY)` in `signOut` are both unawaited. If either call rejects (e.g., device storage full, SecureStore unavailable), the in-memory state and the persisted state diverge silently. On next app launch the user will appear logged out despite having just authenticated (for `signIn` failures), or remain logged in despite having signed out (for `deleteItemAsync` failures in edge cases where the delete throws but state is cleared).
**Fix:** Await both calls. `signIn` and `signOut` should be made `async`, or the promises should be chained with `.catch` to log the error at minimum:
```typescript
const signIn = (newToken: string): void => {
  setToken(newToken);
  SecureStore.setItemAsync(SESSION_KEY, newToken).catch((e) => {
    // Token stored in memory but not persisted — user will be logged out on restart
    console.error('SecureStore write failed', e);
  });
};

const signOut = (): void => {
  setToken(null);
  SecureStore.deleteItemAsync(SESSION_KEY).catch((e) => {
    console.error('SecureStore delete failed', e);
  });
};
```

---

## Warnings

### WR-01: `router.back()` on register "Already have an account?" is unreliable

**File:** `mobile/app/(auth)/register.tsx:117`
**Issue:** The "Already have an account? Log In" link calls `router.back()`. If the register screen is the first screen in the navigation stack (deep link, direct URL, or the auth guard lands here before login in some edge case), `router.back()` will navigate to whatever screen preceded it in history — which may be the splash/index screen or nothing, not the login screen. The user ends up in an unexpected state.
**Fix:** Use an explicit navigation target:
```typescript
<Pressable onPress={() => router.replace('/(auth)/login')} style={styles.linkContainer}>
```
`router.replace` is preferable to `router.push` here to avoid building a back-stack between login and register.

---

### WR-02: JWT payload `email` claim is accessed without runtime validation

**File:** `mobile/app/(tabs)/profile.tsx:15`
**Issue:** `jwtDecode<JwtPayload>(token).email` uses a generic type parameter as the only "validation." If the backend JWT omits the `email` claim (uses `sub`, or uses `user.email` in a nested shape), `email` will be `undefined` at runtime while TypeScript believes it is `string`. The try/catch only guards against structurally malformed JWTs; it does not catch missing claims. The user sees a blank "Signed in as" display with no error.
**Fix:** Validate the decoded payload before use:
```typescript
const decoded = jwtDecode<Record<string, unknown>>(token);
email = typeof decoded.email === 'string' ? decoded.email : '';
```

---

### WR-03: `catch (err: any)` bypasses TypeScript type safety

**File:** `mobile/app/(auth)/login.tsx:35`, `mobile/app/(auth)/register.tsx:35`
**Issue:** Both `onSubmit` handlers use `catch (err: any)`. This disables TypeScript's type checking on the error value and masks the actual Axios error type. While the runtime behavior is currently correct (accessing `err?.response?.status`), future changes to the error handling code have no type guard protection.
**Fix:** Use `unknown` and narrow the type explicitly:
```typescript
} catch (err: unknown) {
  const status = (err as { response?: { status?: number } })?.response?.status;
  // or use an Axios type guard: import { isAxiosError } from 'axios'
  // if (isAxiosError(err)) { const status = err.response?.status; ... }
```
The `isAxiosError` guard from Axios is the cleanest approach here.

---

### WR-04: Password fields missing `textContentType` — iOS autofill and password manager integration broken

**File:** `mobile/app/(auth)/login.tsx:80-88`, `mobile/app/(auth)/register.tsx:80-88`
**Issue:** Neither password `TextInput` sets `textContentType`. On iOS, `textContentType="password"` is required for the system password manager (Keychain, iCloud Keychain, third-party autofill) to offer to fill credentials. On the register screen, `textContentType="newPassword"` triggers the strong password suggestion. Without these, users cannot use autofill, which is a significant usability gap and fails iOS accessibility conventions. The email fields also lack `textContentType="emailAddress"`.
**Fix:**
```tsx
// login.tsx email field
<TextInput textContentType="emailAddress" ... />

// login.tsx password field
<TextInput textContentType="password" secureTextEntry ... />

// register.tsx email field
<TextInput textContentType="emailAddress" ... />

// register.tsx password field
<TextInput textContentType="newPassword" secureTextEntry ... />
```

---

## Info

### IN-01: Unused social auth dependencies inflating bundle and requiring unneeded build configuration

**File:** `mobile/package.json:22-24`
**Issue:** `expo-apple-authentication`, `expo-auth-session`, and `expo-crypto` are listed as dependencies but are not imported in any of the reviewed auth screens. `expo-apple-authentication` in particular requires an Apple Sign-In entitlement in the iOS provisioning profile. If this is not configured, the app will fail App Store review or crash on iOS if the module is auto-linked. These packages add build overhead and native configuration requirements for no current benefit.
**Fix:** Remove the three packages unless social auth is being implemented in this phase. They can be added back when that feature is planned:
```bash
cd mobile && npx expo install --uninstall expo-apple-authentication expo-auth-session expo-crypto
```

---

### IN-02: `react-native-worklets` listed as a direct dependency

**File:** `mobile/package.json:50`
**Issue:** `react-native-worklets` at a pinned version (`0.5.1`) is declared as a direct dependency. This is a transitive dependency of `react-native-reanimated`. Pinning it directly creates a risk of version conflict if `react-native-reanimated` is updated and its bundled worklets version differs from `0.5.1`. Native module version mismatches cause cryptic build failures.
**Fix:** Remove `react-native-worklets` from `dependencies` in `package.json` and let it be resolved as a transitive dependency of `react-native-reanimated`. Only add it back directly if a specific version pin is needed due to a known bug, and document why.

---

_Reviewed: 2026-05-05_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

# Phase 6: Google Sign-In (Full Stack) - Pattern Map

**Mapped:** 2026-05-06
**Files analyzed:** 7 new/modified files
**Analogs found:** 7 / 7

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `backend/src/auth/auth.controller.ts` | controller | request-response | itself (extend) | exact |
| `backend/src/auth/auth.service.ts` | service | CRUD | itself (extend) | exact |
| `backend/src/auth/dto/google-signin.dto.ts` | model/DTO | request-response | `backend/src/auth/dto/login.dto.ts` | exact |
| `backend/src/auth/schemas/user.schema.ts` | model | CRUD | itself (no change needed) | exact |
| `mobile/app/(auth)/login.tsx` | component | request-response | itself (extend) | exact |
| `mobile/app/(auth)/register.tsx` | component | request-response | itself (extend) | exact |
| `mobile/src/context/AuthContext.tsx` | provider | event-driven | itself (extend) | exact |
| `mobile/app.json` | config | — | itself (extend) | exact |

---

## Pattern Assignments

### `backend/src/auth/dto/google-signin.dto.ts` (model/DTO, request-response)

**Analog:** `backend/src/auth/dto/login.dto.ts`

**Full analog for direct copy** (lines 1–9):
```typescript
import { IsEmail, IsString } from 'class-validator';

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  password!: string;
}
```

**New file — copy this structure:**
```typescript
import { IsString, IsNotEmpty } from 'class-validator';

export class GoogleSignInDto {
  @IsString()
  @IsNotEmpty()
  idToken!: string;
}
```

Notes:
- Import `IsString` and `IsNotEmpty` from `class-validator` (consistent with project; `IsEmail` and `MinLength` are already used elsewhere in the same package).
- No optional fields — `idToken` is always required.
- Follow the `!` non-null assertion suffix convention used in all existing DTOs.

---

### `backend/src/auth/auth.controller.ts` (controller, request-response)

**Analog:** itself — extend, do not rewrite.

**Existing imports** (lines 1–5) — add `GoogleSignInDto` to this block:
```typescript
import { Controller, Post, Get, Body, Request, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
// ADD: import { GoogleSignInDto } from './dto/google-signin.dto';
```

**Core method pattern to copy** (lines 17–20 — `login` method):
```typescript
@Post('login')
@HttpCode(HttpStatus.OK)
async login(@Body() dto: LoginDto): Promise<{ token: string }> {
  return this.authService.login(dto);
}
```

**New method — mirror this exactly:**
```typescript
@Post('google')
@HttpCode(HttpStatus.OK)
async googleSignIn(@Body() dto: GoogleSignInDto): Promise<{ token: string }> {
  return this.authService.googleSignIn(dto.idToken);
}
```

Notes:
- `@HttpCode(HttpStatus.OK)` is required on all non-201 POST endpoints (login already does this; google must too).
- Return type `Promise<{ token: string }>` is the established contract for all auth endpoints (D-14).
- No `@UseGuards` — this is a public endpoint like login and register.

---

### `backend/src/auth/auth.service.ts` (service, CRUD)

**Analog:** itself — extend with `googleSignIn()`. The `register()` method (lines 17–38) is the direct template for findOrCreate logic.

**Existing imports** (lines 1–8) — add `google-auth-library`:
```typescript
import { Injectable, ConflictException, UnauthorizedException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from './schemas/user.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
// ADD: import { OAuth2Client } from 'google-auth-library';
```

**JWT issuance pattern to copy** (lines 32–37 from `register()`):
```typescript
return {
  token: this.jwtService.sign({
    sub: user._id.toString(),
    email: user.email,
  }),
};
```

**findOne + create pattern to copy** (lines 18–31 from `register()`):
```typescript
const existing = await this.userModel.findOne({ email: dto.email }).exec();
if (existing) {
  throw new ConflictException('Email already registered');
}

const passwordHash = await bcrypt.hash(dto.password, 12);
const user = await this.userModel.create({
  email: dto.email,
  passwordHash,
  name: dto.name ?? dto.email.split('@')[0],
  googleId: null,
  appleId: null,
});
```

**New method — follow this logic sequence:**
```typescript
async googleSignIn(idToken: string): Promise<{ token: string }> {
  // 1. Verify idToken — throws UnauthorizedException on failure
  const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
  let payload: any;
  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    throw new UnauthorizedException('Invalid Google token');
  }

  const { sub: googleId, email, name } = payload;

  // 2. findOne({ googleId }) — already linked
  let user = await this.userModel.findOne({ googleId }).exec();
  if (user) {
    return { token: this.jwtService.sign({ sub: user._id.toString(), email: user.email }) };
  }

  // 3. findOne({ email }) — auto-link existing email/password account
  user = await this.userModel.findOne({ email }).exec();
  if (user) {
    user.googleId = googleId;
    await user.save();
    return { token: this.jwtService.sign({ sub: user._id.toString(), email: user.email }) };
  }

  // 4. Create new user — passwordHash: null, name from Google profile
  const newUser = await this.userModel.create({
    email,
    passwordHash: null,
    googleId,
    appleId: null,
    name: name ?? email.split('@')[0],
  });
  return { token: this.jwtService.sign({ sub: newUser._id.toString(), email: newUser.email }) };
}
```

Notes:
- `UnauthorizedException` is already imported in the existing file (line 1) — no new import for the error class.
- JWT sign payload `{ sub, email }` matches the exact shape used in `register()` and `login()`.
- `passwordHash: null` on new Google users aligns with how the schema already declares the field (`@Prop({ type: String, default: null })`).
- `OAuth2Client` must be instantiated per-call or as a class-level property — either is fine for MVP; per-call is simplest.

---

### `backend/src/auth/schemas/user.schema.ts` (model, no change)

**No modification required.** The `googleId` field is already present (line 15):
```typescript
@Prop({ type: String, default: null })
googleId!: string | null;
```

And `passwordHash` is already nullable (line 12):
```typescript
@Prop({ type: String, default: null })
passwordHash!: string | null;
```

The schema fully supports the Phase 6 findOrCreate logic without changes.

---

### `mobile/app/(auth)/login.tsx` (component, request-response)

**Analog:** itself — extend. Also mirrors `register.tsx` exactly.

**Existing imports** (lines 1–8) — add GoogleSignin imports:
```typescript
import { useState } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { router } from 'expo-router';
import { useSession } from '@/src/context/AuthContext';
import { apiClient } from '@/src/api/client';
// ADD: import { GoogleSignin, GoogleSigninButton } from '@react-native-google-signin/google-signin';
```

**Loading + disabled pattern to copy** (lines 17, 101–115):
```typescript
const [isLoading, setIsLoading] = useState(false);

// Button disabled pattern:
<Pressable
  onPress={handleSubmit(onSubmit)}
  disabled={isLoading}
  style={({ pressed }) => [
    styles.submitButton,
    isLoading && { opacity: 0.6 },
    pressed && !isLoading && { opacity: 0.8 },
  ]}
>
  {isLoading ? (
    <ActivityIndicator color="#fff" />
  ) : (
    <Text style={styles.submitText}>Log In</Text>
  )}
</Pressable>
```

**setError('root') error pattern to copy** (lines 35–43):
```typescript
} catch (err: any) {
  const status = err?.response?.status;
  if (status === 401) {
    setError('root', { message: 'Incorrect email or password' });
  } else {
    setError('root', { message: 'Something went wrong. Please try again.' });
  }
}
```

**signIn() call pattern to copy** (line 33):
```typescript
signIn(res.data.token);
```

**Insertion point** — insert divider + GoogleSigninButton after the submit Pressable (after line 115), before the navigation link Pressable:
```typescript
{/* "or" divider */}
<View style={styles.divider}>
  <View style={styles.dividerLine} />
  <Text style={styles.dividerText}>or</Text>
  <View style={styles.dividerLine} />
</View>

<GoogleSigninButton
  size={GoogleSigninButton.Size.Wide}
  color={GoogleSigninButton.Color.Light}
  onPress={handleGoogleSignIn}
  disabled={isLoading}
/>
```

**New handler — follows same async try/catch/finally skeleton as `onSubmit`:**
```typescript
const [isGoogleLoading, setIsGoogleLoading] = useState(false);

const handleGoogleSignIn = async () => {
  setIsGoogleLoading(true);
  try {
    await GoogleSignin.hasPlayServices();
    const userInfo = await GoogleSignin.signIn();
    const idToken = userInfo.data?.idToken;
    if (!idToken) throw new Error('No idToken');
    const res = await apiClient.post<{ token: string }>('/auth/google', { idToken });
    signIn(res.data.token);
  } catch (err: any) {
    setError('root', { message: 'Google sign-in failed. Please try again.' });
  } finally {
    setIsGoogleLoading(false);
  }
};
```

**New StyleSheet entries to add** (follow existing style shape — backgroundColor, borderRadius, etc.):
```typescript
divider: {
  flexDirection: 'row',
  alignItems: 'center',
  marginVertical: 20,
},
dividerLine: {
  flex: 1,
  height: 1,
  backgroundColor: '#E0E0E0',
},
dividerText: {
  marginHorizontal: 12,
  color: '#687076',
  fontSize: 14,
},
```

Notes:
- `GoogleSigninButton` takes `disabled` prop directly — no need for a wrapping Pressable.
- Use a single `isLoading` or separate `isGoogleLoading` state — using separate state means both buttons can independently show loading. Disable both buttons when either is loading.
- `GoogleSignin.configure()` with `webClientId` must be called once at app startup (e.g., in the root layout or at module scope), not inside the handler.

---

### `mobile/app/(auth)/register.tsx` (component, request-response)

**Analog:** `mobile/app/(auth)/login.tsx` — identical pattern, identical insertion.

Apply exactly the same changes as `login.tsx`:
- Same imports addition
- Same `handleGoogleSignIn` handler (copied verbatim — endpoint is `/auth/google` in both cases)
- Same divider + `GoogleSigninButton` JSX insertion after the submit Pressable (after line 115 in register.tsx)
- Same new StyleSheet entries

The only difference from login.tsx: the submit button label reads "Create Account" and error messages differ for the email/password path. The Google sign-in handler is identical.

---

### `mobile/src/context/AuthContext.tsx` (provider, event-driven)

**Analog:** itself — single-line change.

**Current interceptor condition** (line 85):
```typescript
if (error.response?.status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register')) {
```

**Updated condition — add `/auth/google` exemption:**
```typescript
if (
  error.response?.status === 401 &&
  !url.includes('/auth/login') &&
  !url.includes('/auth/register') &&
  !url.includes('/auth/google')
) {
```

No other changes to this file. All other imports, hooks, signIn/signOut, and SecureStore logic remain identical.

---

### `mobile/app.json` (config)

**Analog:** itself — additive changes only.

**Existing Android block** (lines 11–17) — add `googleServicesFile`:
```json
"android": {
  "package": "com.ridetogether.app",
  "googleServicesFile": "./google-services.json",
  "adaptiveIcon": {
    "foregroundImage": "./assets/images/android-icon-foreground.png",
    "backgroundColor": "#ffffff"
  }
}
```

**Existing iOS block** (lines 18–21) — add Google client ID:
```json
"ios": {
  "bundleIdentifier": "com.ridetogether.app",
  "supportsTablet": false,
  "googleServicesFile": "./GoogleService-Info.plist"
}
```

**Existing plugins array** (lines 26–45) — add `@react-native-google-signin/google-signin` plugin:
```json
"plugins": [
  "expo-router",
  ["expo-splash-screen", { ... }],
  "expo-web-browser",
  "expo-secure-store",
  ["react-native-maps", { "googleMapsApiKey": "PLACEHOLDER_REPLACE_BEFORE_BUILD" }],
  "@react-native-google-signin/google-signin"
]
```

Notes:
- `google-services.json` goes in `mobile/` root (same level as app.json).
- `GoogleService-Info.plist` goes in `mobile/` root.
- The plugin entry `"@react-native-google-signin/google-signin"` triggers the native module config in EAS builds. No additional options object needed for basic setup.

---

## Shared Patterns

### Auth endpoint return shape
**Source:** `backend/src/auth/auth.controller.ts` lines 12–14 and 17–20
**Apply to:** `POST /auth/google` controller method and service method
```typescript
// Controller return type:
Promise<{ token: string }>

// Service return value:
return {
  token: this.jwtService.sign({ sub: user._id.toString(), email: user.email }),
};
```

### Inline root error (mobile)
**Source:** `mobile/app/(auth)/login.tsx` lines 35–43 and 97–99
**Apply to:** `handleGoogleSignIn` in both `login.tsx` and `register.tsx`
```typescript
// Catch block:
setError('root', { message: 'Google sign-in failed. Please try again.' });

// JSX rendering:
{errors.root && (
  <Text style={[styles.errorText, { marginBottom: 8 }]}>{errors.root.message}</Text>
)}
```
The `errors.root` display block already exists in both screens — no JSX change needed there.

### Loading/disabled state (mobile)
**Source:** `mobile/app/(auth)/login.tsx` lines 17, 101–115
**Apply to:** `GoogleSigninButton` disabled prop in both screens
```typescript
const [isLoading, setIsLoading] = useState(false);
// ... isLoading gates both the email/password Pressable and the GoogleSigninButton
disabled={isLoading}
```

### 401 interceptor exemption
**Source:** `mobile/src/context/AuthContext.tsx` line 85
**Apply to:** same file — add `/auth/google` to the condition
```typescript
!url.includes('/auth/login') && !url.includes('/auth/register') && !url.includes('/auth/google')
```

### class-validator DTO decorators
**Source:** `backend/src/auth/dto/login.dto.ts` and `register.dto.ts`
**Apply to:** `backend/src/auth/dto/google-signin.dto.ts`
```typescript
import { IsString, IsNotEmpty } from 'class-validator';
// Decorators stacked above property, property uses ! non-null assertion
```

---

## No Analog Found

No files in this phase lack analogs. All 7 files are direct extensions of existing code with clear patterns to copy.

---

## Metadata

**Analog search scope:** `backend/src/auth/`, `mobile/app/(auth)/`, `mobile/src/context/`, `mobile/app.json`
**Files scanned:** 9
**Pattern extraction date:** 2026-05-06

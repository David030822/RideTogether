# Coding Conventions

**Analysis date:** 2026-06-12

## Formatting

**Prettier** v3.4.2 (`backend/.prettierrc`):
```json
{
  "singleQuote": true,
  "trailingComma": "all"
}
```

**ESLint** v8.57.1 on backend (`@typescript-eslint` v7) with relaxed rules: `no-explicit-any` and `explicit-function-return-type` are not enforced. Mobile uses `expo lint` (ESLint 9 flat config); `web/landing` uses `eslint-config-next`.

## Naming

| Element | Convention | Example |
|---------|-----------|---------|
| Backend files | kebab-case + role suffix | `rides.service.ts`, `jwt-auth.guard.ts`, `create-ride.dto.ts` |
| Classes | PascalCase + role suffix | `RidesService`, `JwtAuthGuard`, `CreateRideDto` |
| Interfaces/types | PascalCase, no `I` prefix | `CreateRidePayload`, `UpdateRidePayload` |
| Status unions | string literal unions | `'friends' \| 'pending_sent'` |
| Functions/vars | camelCase, descriptive verbs | `toProfile`, `hasObjectId`, `sendPasswordResetEmail` |
| Mobile screens | kebab-case files in `mobile/app/` | `ride-detail.tsx`, `buddy-profile.tsx` |
| Mobile contexts | PascalCase files | `AuthContext.tsx`, `ThemeContext.tsx` |
| Mobile API fns | camelCase async wrappers | `createRide()`, `joinRide()` in `mobile/src/api/rides.ts` |

## Imports

- Backend: NestJS decorators grouped first from `@nestjs/common`, then relative imports (guards, services, DTOs) — see `backend/src/rides/rides.controller.ts`.
- Mobile: path alias `@/` maps to the `mobile/` project root.
- Screens import API modules (`mobile/src/api/*`), never Axios directly; the shared instance lives in `mobile/src/api/client.ts`.

## Error Handling

- Services throw NestJS HTTP exceptions: `NotFoundException`, `ConflictException`, `UnauthorizedException` — thrown at the service layer, never in controllers (`backend/src/auth/auth.service.ts`).
- Request validation via `class-validator` DTOs + global `ValidationPipe` in `backend/src/main.ts` — invalid payloads rejected with 400 before reaching handlers.
- Mobile: Axios errors surface through React Query `error` states; auth failures handled by interceptors registered in `mobile/src/context/AuthContext.tsx`.

## Patterns

**Controller shape** — class-level guard, thin handlers delegating to service:
```ts
@UseGuards(JwtAuthGuard)
@Controller('rides')
export class RidesController {
  constructor(private readonly ridesService: RidesService) {}

  @Post()
  create(@Request() req: { user: { userId: string } }, @Body() dto: CreateRideDto) {
    return this.ridesService.create(req.user.userId, dto);
  }
}
```

**Design-decision comments** — numbered `D-XX` markers (e.g. `D-07`, `D-12`) record rationale inline in backend code. Keep the numbering when touching adjacent code.

**Data mapping helpers** — schema documents converted to API shapes via small named helpers (`toProfile`), not inline object spreads.

**Mobile forms** — `react-hook-form` + `zod` resolvers (`@hookform/resolvers`).

**Auth tokens** — JWT stored in `expo-secure-store`; attach via Axios interceptor, never manual headers per call.

## Logging

- Backend: NestJS `Logger` with module-level instances.
- No structured logging or log aggregation — console output only (MVP scope).

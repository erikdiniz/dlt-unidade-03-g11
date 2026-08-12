# Admin Login (JWT Cookie) — Design

## Goal

Add simple role-based access to the SPDI web app:

- **Guest (non-admin):** access only to Verificar (`/verificar`) and the public verify API.
- **Admin:** access to Verificar plus Registrar, Gerenciar, and Auditoria, and to the corresponding admin APIs.

Validation is intentionally simple: admin secrets live in the backend `process.env`. The frontend never reads those secrets. Successful login issues a JWT in an HTTP-only cookie.

## Decisions

| Topic | Choice |
| --- | --- |
| Guest access | Open by default — no login required for Verificar |
| Admin unlock | Login with an admin key checked against env |
| API enforcement | Yes — admin routes require a valid JWT |
| Session | JWT in HTTP-only cookie (not localStorage) |
| Approach | Login endpoint + cookie JWT + Express middleware |

## Architecture

```
[Guest browser] --public--> /verificar, POST /api/verificacoes
[Admin browser] --login--> POST /api/auth/login { key }
                         <-- Set-Cookie: spdi_token (JWT, httpOnly)
[Admin browser] --cookie--> /api/documentos, /api/eventos, /api/alertas
[Any browser]   --cookie--> GET /api/auth/me  → { role: "admin" | "guest" }
```

### Backend

- New auth router under `/api/auth`.
- On login, compare submitted key to `ADMIN_KEYS` (comma-separated list in `back-end/.env`).
- If match: sign JWT with `JWT_SECRET`, payload includes `{ role: "admin" }`, set cookie `spdi_token`.
- If no match: `401` with `{ erro: "..." }`.
- Middleware `requireAdmin` verifies JWT from cookie and attaches `req.user`; applied to `/api/documentos`, `/api/eventos`, `/api/alertas`.
- `/api/verificacoes` and `/health` remain public.
- CORS: allow `CORS_ORIGIN` (Vite origin) with `credentials: true`.
- Cookie flags: `httpOnly: true`, `sameSite: "lax"`, `secure` only when `NODE_ENV === "production"`, max-age ~8 hours.
- Logout clears the cookie.

### Frontend

- New `/login` page: single key/password field, submit, show error on failure.
- `AuthContext` (or equivalent) calls `GET /api/auth/me` on load to resolve `role`.
- Nav: guests see Verificar + link to login; admins see all links + logout.
- Route guard: `/registrar`, `/gerenciar`, `/auditoria` redirect to `/login` when not admin.
- After successful login, redirect to `/verificar` or the previously intended admin route.
- All `fetch` calls use `credentials: "include"`.

## Env vars (backend only)

```env
ADMIN_KEYS=lab-admin-key,another-key
JWT_SECRET=change-me-to-a-long-random-string
CORS_ORIGIN=http://localhost:5173
```

Do not put admin keys or JWT secret in the Vite/`web` env.

## API contract

| Method | Path | Auth | Behavior |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | Public | Body `{ "key": string }`. Sets cookie or `401`. |
| `POST` | `/api/auth/logout` | Public | Clears cookie. |
| `GET` | `/api/auth/me` | Cookie optional | `{ "role": "admin" }` or `{ "role": "guest" }`. |
| `*` | `/api/documentos/*` | Admin JWT | `401` if missing/invalid. |
| `*` | `/api/eventos/*` | Admin JWT | `401` if missing/invalid. |
| `*` | `/api/alertas/*` | Admin JWT | `401` if missing/invalid. |
| `POST` | `/api/verificacoes` | Public | Unchanged. |

## Components / files (expected)

**Backend**

- `back-end/src/routes/auth.js` — login, logout, me
- `back-end/src/middleware/requireAdmin.js` — JWT cookie check
- Wire into `app.js`; add deps `jsonwebtoken`, `cookie-parser`
- Update `back-end/.env` (and optionally `.env.example` if present)

**Frontend**

- `web/src/pages/LoginPage.tsx`
- `web/src/auth/AuthContext.tsx` (or similar)
- `web/src/components/RequireAdmin.tsx` (route guard)
- Update `Nav.tsx`, `App.tsx`, `api/client.ts`, `api/index.ts`

## Error handling

- Wrong admin key → `401` `{ erro: "Chave inválida" }` (or equivalent Portuguese message matching existing API style).
- Missing/invalid/expired JWT on admin API → `401` `{ erro: "Não autorizado" }`.
- Frontend shows login form error; admin pages redirect to login on unauthorized.

## Out of scope

- User accounts, passwords hashing DB, refresh tokens, RBAC beyond admin/guest.
- Protecting Verificar / making guests enter a key.
- Production hardening beyond cookie flags and env-based secrets (rate limiting, CSRF tokens, etc.).

## Success criteria

1. Unauthenticated users can use Verificar only; admin nav links are hidden.
2. Direct URL to admin pages redirects to login.
3. Correct env key logs in, sets httpOnly cookie, unlocks UI and admin APIs.
4. Wrong key does not set a session.
5. Logout clears access; refresh without cookie returns to guest.
6. Admin keys and JWT secret exist only on the API (`process.env`).

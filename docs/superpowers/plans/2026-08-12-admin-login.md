# Admin Login (JWT Cookie) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add guest vs admin access so guests only use Verificar, while admins unlock the rest via an env-checked key that issues a JWT in an HTTP-only cookie.

**Architecture:** Backend `POST /api/auth/login` validates against `ADMIN_KEYS`, sets `spdi_token` JWT cookie; `requireAdmin` middleware protects documentos/eventos/alertas. Frontend uses `credentials: "include"`, `AuthContext` + `/api/auth/me`, a login page, nav gating, and route redirects for admin pages.

**Tech Stack:** Express (CommonJS), `jsonwebtoken`, `cookie-parser`, React + Vite + Mantine + react-router-dom, Vitest (web), Node built-in test + `supertest` (back-end).

**Spec:** `docs/superpowers/specs/2026-08-12-admin-login-design.md`

## Global Constraints

- Admin secrets and `JWT_SECRET` live only in `back-end` `process.env` — never in Vite/`web` env.
- Guests need no login for `/verificar` and `POST /api/verificacoes`.
- Cookie name: `spdi_token`; JWT payload includes `{ role: "admin" }`.
- Error bodies use `{ erro: "..." }` (Portuguese), matching existing API style.
- Cookie: `httpOnly: true`, `sameSite: "lax"`, `secure` only when `NODE_ENV === "production"`, max-age 8 hours.
- CORS must allow credentials for `CORS_ORIGIN` (default `http://localhost:5173`).

## File structure

| File | Responsibility |
| --- | --- |
| `back-end/src/auth/keys.js` | Parse `ADMIN_KEYS`, check submitted key |
| `back-end/src/auth/jwt.js` | Sign/verify JWT, cookie options helper |
| `back-end/src/middleware/requireAdmin.js` | Reject requests without valid admin JWT cookie |
| `back-end/src/routes/auth.js` | `login`, `logout`, `me` |
| `back-end/src/app.js` | CORS+credentials, cookie-parser, mount auth + protect admin routers |
| `back-end/.env` | Add `ADMIN_KEYS`, `JWT_SECRET`, `CORS_ORIGIN` |
| `back-end/src/auth/keys.test.js` | Unit tests for key parsing/matching |
| `back-end/src/routes/auth.test.js` | Integration tests for auth + middleware via supertest |
| `web/src/api/client.ts` | Always send `credentials: "include"` |
| `web/src/api/index.ts` | `login`, `logout`, `getMe` helpers |
| `web/src/auth/AuthContext.tsx` | Load role from `/api/auth/me`, expose login/logout |
| `web/src/components/RequireAdmin.tsx` | Redirect non-admins to `/login` |
| `web/src/pages/LoginPage.tsx` | Admin key form |
| `web/src/components/Nav.tsx` | Role-based links + logout |
| `web/src/App.tsx` / `web/src/main.tsx` | Routes + wrap `AuthProvider` |

---

### Task 1: Backend auth helpers (keys + JWT)

**Files:**
- Create: `back-end/src/auth/keys.js`
- Create: `back-end/src/auth/jwt.js`
- Create: `back-end/src/auth/keys.test.js`
- Modify: `back-end/package.json` (deps + test script)
- Modify: `back-end/.env`

**Interfaces:**
- Consumes: `process.env.ADMIN_KEYS`, `process.env.JWT_SECRET`, `process.env.NODE_ENV`
- Produces:
  - `parseAdminKeys(raw: string | undefined): string[]`
  - `isAdminKey(key: string): boolean`
  - `signAdminToken(): string`
  - `verifyAdminToken(token: string): { role: "admin" }` (throws if invalid)
  - `cookieOptions(): object` (for `res.cookie` / `clearCookie`)
  - `TOKEN_COOKIE_NAME = "spdi_token"`
  - `TOKEN_MAX_AGE_MS = 8 * 60 * 60 * 1000`

- [ ] **Step 1: Install backend auth dependencies**

From `back-end/`:

```bash
npm install jsonwebtoken cookie-parser
npm install -D supertest
```

Add to `back-end/package.json` scripts:

```json
"test": "node --test src/**/*.test.js"
```

- [ ] **Step 2: Write failing key tests**

Create `back-end/src/auth/keys.test.js`:

```js
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

describe("admin keys", () => {
  it("parses comma-separated keys and trims whitespace", () => {
    const { parseAdminKeys } = require("./keys");
    assert.deepEqual(parseAdminKeys(" a ,b,  c "), ["a", "b", "c"]);
  });

  it("returns empty list for missing env", () => {
    const { parseAdminKeys } = require("./keys");
    assert.deepEqual(parseAdminKeys(undefined), []);
  });

  it("matches a configured admin key", () => {
    process.env.ADMIN_KEYS = "lab-admin-key,other";
    // clear require cache so module re-reads if it caches at load — prefer reading env inside isAdminKey each call
    delete require.cache[require.resolve("./keys")];
    const { isAdminKey } = require("./keys");
    assert.equal(isAdminKey("lab-admin-key"), true);
    assert.equal(isAdminKey("wrong"), false);
  });
});
```

- [ ] **Step 3: Run tests — expect FAIL**

```bash
cd back-end && npm test
```

Expected: FAIL — `Cannot find module './keys'` (or similar).

- [ ] **Step 4: Implement keys + JWT helpers**

Create `back-end/src/auth/keys.js`:

```js
function parseAdminKeys(raw) {
  if (!raw || typeof raw !== "string") return [];
  return raw
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
}

function isAdminKey(key) {
  if (!key || typeof key !== "string") return false;
  return parseAdminKeys(process.env.ADMIN_KEYS).includes(key);
}

module.exports = { parseAdminKeys, isAdminKey };
```

Create `back-end/src/auth/jwt.js`:

```js
const jwt = require("jsonwebtoken");

const TOKEN_COOKIE_NAME = "spdi_token";
const TOKEN_MAX_AGE_MS = 8 * 60 * 60 * 1000;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET não configurado.");
  }
  return secret;
}

function signAdminToken() {
  return jwt.sign({ role: "admin" }, getJwtSecret(), {
    expiresIn: "8h",
  });
}

function verifyAdminToken(token) {
  const payload = jwt.verify(token, getJwtSecret());
  if (!payload || payload.role !== "admin") {
    throw new Error("Token inválido.");
  }
  return { role: "admin" };
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: TOKEN_MAX_AGE_MS,
    path: "/",
  };
}

module.exports = {
  TOKEN_COOKIE_NAME,
  TOKEN_MAX_AGE_MS,
  signAdminToken,
  verifyAdminToken,
  cookieOptions,
};
```

- [ ] **Step 5: Update `back-end/.env`**

Append (use a lab-only key; do not commit real secrets if this file is private already — it already holds private keys for the lab):

```env
ADMIN_KEYS=lab-admin-key
JWT_SECRET=dev-jwt-secret-change-me
CORS_ORIGIN=http://localhost:5173
```

- [ ] **Step 6: Run tests — expect PASS**

```bash
cd back-end && npm test
```

Expected: PASS for `keys.test.js`.

- [ ] **Step 7: Commit**

```bash
git add back-end/package.json back-end/package-lock.json back-end/src/auth/keys.js back-end/src/auth/jwt.js back-end/src/auth/keys.test.js
git commit -m "feat: add admin key and JWT helpers"
```

Do **not** commit `.env` if the repo normally ignores it; if `.env` is already tracked in this lab, updating it locally is fine — avoid forcing a commit of secrets unless the project already tracks `.env`.

---

### Task 2: Auth routes, middleware, CORS, protect admin APIs

**Files:**
- Create: `back-end/src/middleware/requireAdmin.js`
- Create: `back-end/src/routes/auth.js`
- Create: `back-end/src/routes/auth.test.js`
- Modify: `back-end/src/app.js`

**Interfaces:**
- Consumes: `isAdminKey`, `signAdminToken`, `verifyAdminToken`, `cookieOptions`, `TOKEN_COOKIE_NAME`
- Produces:
  - `POST /api/auth/login` body `{ key: string }` → sets cookie or `401 { erro: "Chave inválida." }`
  - `POST /api/auth/logout` → clears cookie, `{ ok: true }`
  - `GET /api/auth/me` → `{ role: "admin" | "guest" }`
  - `requireAdmin(req, res, next)` → `401 { erro: "Não autorizado." }` if invalid
  - Admin routers (`/api/documentos`, `/api/eventos`, `/api/alertas`) mount behind `requireAdmin`

- [ ] **Step 1: Write failing auth integration tests**

Create `back-end/src/routes/auth.test.js`:

```js
const { describe, it, before } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

describe("auth API", () => {
  let app;

  before(() => {
    process.env.ADMIN_KEYS = "lab-admin-key";
    process.env.JWT_SECRET = "test-jwt-secret";
    process.env.CORS_ORIGIN = "http://localhost:5173";
    // app must load after env is set
    delete require.cache[require.resolve("../app")];
    app = require("../app");
  });

  it("rejects wrong key", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ key: "wrong" });
    assert.equal(res.status, 401);
    assert.equal(res.body.erro, "Chave inválida.");
  });

  it("logs in with admin key and reports admin on /me", async () => {
    const agent = request.agent(app);
    const login = await agent.post("/api/auth/login").send({ key: "lab-admin-key" });
    assert.equal(login.status, 200);
    assert.equal(login.body.role, "admin");

    const me = await agent.get("/api/auth/me");
    assert.equal(me.status, 200);
    assert.equal(me.body.role, "admin");
  });

  it("returns guest on /me without cookie", async () => {
    const res = await request(app).get("/api/auth/me");
    assert.equal(res.status, 200);
    assert.equal(res.body.role, "guest");
  });

  it("blocks admin API without cookie", async () => {
    const res = await request(app).get("/api/eventos");
    assert.equal(res.status, 401);
    assert.equal(res.body.erro, "Não autorizado.");
  });

  it("allows admin API with cookie after login", async () => {
    const agent = request.agent(app);
    await agent.post("/api/auth/login").send({ key: "lab-admin-key" });
    const res = await agent.get("/api/eventos");
    // May be 200 (list) or 500 if DB missing — must NOT be 401
    assert.notEqual(res.status, 401);
  });

  it("logout returns to guest", async () => {
    const agent = request.agent(app);
    await agent.post("/api/auth/login").send({ key: "lab-admin-key" });
    const logout = await agent.post("/api/auth/logout");
    assert.equal(logout.status, 200);
    const me = await agent.get("/api/auth/me");
    assert.equal(me.body.role, "guest");
  });
});
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
cd back-end && node --test src/routes/auth.test.js
```

Expected: FAIL (404 on `/api/auth/login` or missing modules).

- [ ] **Step 3: Implement middleware + auth router**

Create `back-end/src/middleware/requireAdmin.js`:

```js
const {
  TOKEN_COOKIE_NAME,
  verifyAdminToken,
} = require("../auth/jwt");

function requireAdmin(req, res, next) {
  const token = req.cookies?.[TOKEN_COOKIE_NAME];
  if (!token) {
    return res.status(401).json({ erro: "Não autorizado." });
  }
  try {
    req.user = verifyAdminToken(token);
    return next();
  } catch {
    return res.status(401).json({ erro: "Não autorizado." });
  }
}

module.exports = requireAdmin;
```

Create `back-end/src/routes/auth.js`:

```js
const express = require("express");
const { isAdminKey } = require("../auth/keys");
const {
  TOKEN_COOKIE_NAME,
  signAdminToken,
  verifyAdminToken,
  cookieOptions,
} = require("../auth/jwt");

const router = express.Router();

router.post("/login", (req, res) => {
  const { key } = req.body ?? {};
  if (!isAdminKey(key)) {
    return res.status(401).json({ erro: "Chave inválida." });
  }
  const token = signAdminToken();
  res.cookie(TOKEN_COOKIE_NAME, token, cookieOptions());
  return res.json({ role: "admin" });
});

router.post("/logout", (_req, res) => {
  res.clearCookie(TOKEN_COOKIE_NAME, cookieOptions());
  return res.json({ ok: true });
});

router.get("/me", (req, res) => {
  const token = req.cookies?.[TOKEN_COOKIE_NAME];
  if (!token) {
    return res.json({ role: "guest" });
  }
  try {
    verifyAdminToken(token);
    return res.json({ role: "admin" });
  } catch {
    return res.json({ role: "guest" });
  }
});

module.exports = router;
```

- [ ] **Step 4: Wire `app.js`**

Replace `back-end/src/app.js` with:

```js
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const documentosRouter = require("./routes/documentos");
const verificacoesRouter = require("./routes/verificacoes");
const eventosRouter = require("./routes/eventos");
const alertasRouter = require("./routes/alertas");
const authRouter = require("./routes/auth");
const requireAdmin = require("./middleware/requireAdmin");

const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRouter);
app.use("/api/verificacoes", verificacoesRouter);
app.use("/api/documentos", requireAdmin, documentosRouter);
app.use("/api/eventos", requireAdmin, eventosRouter);
app.use("/api/alertas", requireAdmin, alertasRouter);

app.get("/health", (req, res) => res.json({ status: "ok" }));

module.exports = app;
```

- [ ] **Step 5: Run tests — expect PASS**

```bash
cd back-end && npm test
```

Expected: all auth + keys tests PASS. (Eventos may return non-401 as asserted.)

- [ ] **Step 6: Commit**

```bash
git add back-end/src/middleware/requireAdmin.js back-end/src/routes/auth.js back-end/src/routes/auth.test.js back-end/src/app.js back-end/package.json back-end/package-lock.json
git commit -m "feat: add JWT cookie auth and protect admin APIs"
```

---

### Task 3: Frontend API client — credentials + auth helpers

**Files:**
- Modify: `web/src/api/client.ts`
- Modify: `web/src/api/index.ts`
- Modify: `web/src/api/index.test.ts`

**Interfaces:**
- Consumes: existing `apiRequest`
- Produces:
  - `apiRequest` always merges `credentials: "include"`
  - `login(key: string): Promise<{ role: "admin" }>`
  - `logout(): Promise<void>`
  - `getMe(): Promise<{ role: "admin" | "guest" }>`

- [ ] **Step 1: Update failing/expected client tests**

In `web/src/api/index.test.ts`, for every `expect(fetchMock).toHaveBeenCalledWith(...)`, also assert credentials. Add a dedicated test:

```ts
it("sends credentials on requests", async () => {
  fetchMock.mockResolvedValueOnce(jsonResponse([]));
  await listarEventos();
  expect(fetchMock).toHaveBeenCalledWith(
    "http://localhost:3000/api/eventos",
    expect.objectContaining({ credentials: "include" })
  );
});

it("logs in via POST /api/auth/login", async () => {
  fetchMock.mockResolvedValueOnce(jsonResponse({ role: "admin" }));
  const result = await login("lab-admin-key");
  expect(result.role).toBe("admin");
  expect(fetchMock).toHaveBeenCalledWith(
    "http://localhost:3000/api/auth/login",
    expect.objectContaining({
      method: "POST",
      credentials: "include",
      body: JSON.stringify({ key: "lab-admin-key" }),
    })
  );
});
```

Import `login` (and later `logout` / `getMe` if tested) from `./index`.

- [ ] **Step 2: Run tests — expect FAIL**

```bash
cd web && npm test -- src/api/index.test.ts
```

Expected: FAIL — missing `credentials: "include"` and/or `login` export.

- [ ] **Step 3: Implement client + auth API helpers**

Update `web/src/api/client.ts` `apiRequest` fetch call to:

```ts
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
```

Append to `web/src/api/index.ts`:

```ts
export type AuthRole = "admin" | "guest";

export async function login(key: string): Promise<{ role: "admin" }> {
  return apiRequest<{ role: "admin" }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ key }),
  });
}

export async function logout(): Promise<void> {
  await apiRequest<{ ok: boolean }>("/api/auth/logout", {
    method: "POST",
  });
}

export async function getMe(): Promise<{ role: AuthRole }> {
  return apiRequest<{ role: AuthRole }>("/api/auth/me");
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
cd web && npm test -- src/api/index.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add web/src/api/client.ts web/src/api/index.ts web/src/api/index.test.ts
git commit -m "feat: send credentials and add auth API helpers"
```

---

### Task 4: AuthContext, LoginPage, route guard, Nav

**Files:**
- Create: `web/src/auth/AuthContext.tsx`
- Create: `web/src/components/RequireAdmin.tsx`
- Create: `web/src/pages/LoginPage.tsx`
- Modify: `web/src/components/Nav.tsx`
- Modify: `web/src/App.tsx`
- Modify: `web/src/main.tsx`

**Interfaces:**
- Consumes: `login`, `logout`, `getMe` from `../api`
- Produces:
  - `useAuth(): { role: AuthRole; loading: boolean; login: (key: string) => Promise<void>; logout: () => Promise<void> }`
  - `<RequireAdmin>` wraps admin routes
  - `/login` route

- [ ] **Step 1: Create AuthContext**

Create `web/src/auth/AuthContext.tsx`:

```tsx
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  getMe,
  login as apiLogin,
  logout as apiLogout,
  type AuthRole,
} from "../api";

type AuthContextValue = {
  role: AuthRole;
  loading: boolean;
  login: (key: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<AuthRole>("guest");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const me = await getMe();
        if (!cancelled) setRole(me.role);
      } catch {
        if (!cancelled) setRole("guest");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (key: string) => {
    const result = await apiLogin(key);
    setRole(result.role);
  }, []);

  const logout = useCallback(async () => {
    await apiLogout();
    setRole("guest");
  }, []);

  const value = useMemo(
    () => ({ role, loading, login, logout }),
    [role, loading, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
```

- [ ] **Step 2: Create RequireAdmin + LoginPage**

Create `web/src/components/RequireAdmin.tsx`:

```tsx
import { Center, Loader } from "@mantine/core";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { role, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <Center py="xl">
        <Loader color="tealAccent" />
      </Center>
    );
  }

  if (role !== "admin") {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return children;
}
```

Create `web/src/pages/LoginPage.tsx`:

```tsx
import { Alert, Button, Paper, PasswordInput, Stack, Text, Title } from "@mantine/core";
import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { ApiError } from "../api/client";

export function LoginPage() {
  const { role, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from =
    (location.state as { from?: string } | null)?.from &&
    (location.state as { from?: string }).from !== "/login"
      ? (location.state as { from: string }).from
      : "/verificar";

  const [key, setKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && role === "admin") {
    return <Navigate to={from} replace />;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(key);
      navigate(from, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Falha ao autenticar.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Paper p="lg" radius="md" withBorder bg="dark.7">
      <form onSubmit={onSubmit}>
        <Stack gap="md">
          <div>
            <Title order={3}>Acesso admin</Title>
            <Text c="dimmed" size="sm" mt={4}>
              Informe a chave de administrador para liberar registrar, gerenciar e auditoria.
            </Text>
          </div>
          {error && (
            <Alert color="red" title="Erro">
              {error}
            </Alert>
          )}
          <PasswordInput
            label="Chave admin"
            value={key}
            onChange={(e) => setKey(e.currentTarget.value)}
            required
            autoComplete="current-password"
          />
          <Button type="submit" loading={submitting} color="tealAccent">
            Entrar
          </Button>
        </Stack>
      </form>
    </Paper>
  );
}
```

- [ ] **Step 3: Update Nav**

Replace `web/src/components/Nav.tsx` with role-aware links:

```tsx
import { Badge, Button, Group, Text, Title } from "@mantine/core";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

const guestLinks = [{ to: "/verificar", label: "Verificar" }];

const adminLinks = [
  { to: "/verificar", label: "Verificar" },
  { to: "/registrar", label: "Registrar" },
  { to: "/gerenciar", label: "Gerenciar" },
  { to: "/auditoria", label: "Auditoria" },
];

export function Nav() {
  const { role, loading, logout } = useAuth();
  const navigate = useNavigate();
  const links = role === "admin" ? adminLinks : guestLinks;

  async function onLogout() {
    await logout();
    navigate("/verificar");
  }

  return (
    <Group justify="space-between" align="center" mb="xl" wrap="wrap" gap="md">
      <Group gap="sm">
        <Title order={3} c="gray.0">
          SPDI
        </Title>
        <Badge variant="light" color="tealAccent" size="sm">
          API
        </Badge>
        {!loading && (
          <Badge variant="outline" color={role === "admin" ? "tealAccent" : "gray"} size="sm">
            {role === "admin" ? "Admin" : "Convidado"}
          </Badge>
        )}
      </Group>
      <Group gap="xs">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            style={({ isActive }) => ({
              textDecoration: "none",
              color: isActive
                ? "var(--mantine-color-tealAccent-3)"
                : "var(--mantine-color-gray-4)",
              fontWeight: 600,
              padding: "0.4rem 0.75rem",
              borderRadius: "999px",
              background: isActive ? "rgba(15, 168, 146, 0.12)" : "transparent",
            })}
          >
            <Text span size="sm">
              {link.label}
            </Text>
          </NavLink>
        ))}
        {!loading && role !== "admin" && (
          <NavLink
            to="/login"
            style={({ isActive }) => ({
              textDecoration: "none",
              color: isActive
                ? "var(--mantine-color-tealAccent-3)"
                : "var(--mantine-color-gray-4)",
              fontWeight: 600,
              padding: "0.4rem 0.75rem",
              borderRadius: "999px",
              background: isActive ? "rgba(15, 168, 146, 0.12)" : "transparent",
            })}
          >
            <Text span size="sm">
              Admin
            </Text>
          </NavLink>
        )}
        {!loading && role === "admin" && (
          <Button variant="subtle" color="gray" size="compact-sm" onClick={onLogout}>
            Sair
          </Button>
        )}
      </Group>
    </Group>
  );
}
```

- [ ] **Step 4: Wire App + AuthProvider**

Update `web/src/App.tsx`:

```tsx
import { Container } from "@mantine/core";
import { Navigate, Route, Routes } from "react-router-dom";
import { Nav } from "./components/Nav";
import { RequireAdmin } from "./components/RequireAdmin";
import { AuditPage } from "./pages/AuditPage";
import { LoginPage } from "./pages/LoginPage";
import { ManagePage } from "./pages/ManagePage";
import { RegisterPage } from "./pages/RegisterPage";
import { VerifyPage } from "./pages/VerifyPage";

export default function App() {
  return (
    <div className="app-shell">
      <Container size="sm" py="xl" px="md">
        <Nav />
        <Routes>
          <Route path="/" element={<Navigate to="/verificar" replace />} />
          <Route path="/verificar" element={<VerifyPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/registrar"
            element={
              <RequireAdmin>
                <RegisterPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/gerenciar"
            element={
              <RequireAdmin>
                <ManagePage />
              </RequireAdmin>
            }
          />
          <Route
            path="/auditoria"
            element={
              <RequireAdmin>
                <AuditPage />
              </RequireAdmin>
            }
          />
        </Routes>
      </Container>
    </div>
  );
}
```

In `web/src/main.tsx`, wrap inside `BrowserRouter`:

```tsx
import { AuthProvider } from "./auth/AuthContext";

// ...
      <BrowserRouter>
        <AuthProvider>
          <EventFeedProvider>
            <App />
          </EventFeedProvider>
        </AuthProvider>
      </BrowserRouter>
```

Note: `EventFeedProvider` may call admin APIs — if it errors for guests, that is acceptable as long as Verificar still works; do not expand scope unless it breaks the guest page. If guests hit 401 from the feed, gate the feed fetch on `role === "admin"` in a follow-up only if VerifyPage breaks.

- [ ] **Step 5: Check EventFeed for guest breakage**

Open `web/src/hooks/useEventFeed.tsx`. If it unconditionally calls `listarEventos` / `listarAlertas`, update it to skip fetching when `useAuth().role !== "admin"` (or catch 401 and no-op). Minimal change only — guests must not see a broken Verificar page.

- [ ] **Step 6: Manual verification**

1. Restart backend (`npm run dev` in `back-end`) with updated `.env`.
2. Open frontend; confirm only Verificar + Admin in nav.
3. Visit `/registrar` → redirect to `/login`.
4. Login with wrong key → error.
5. Login with `lab-admin-key` → full nav; admin APIs work.
6. Sair → guest again; DevTools Application → cookie `spdi_token` cleared.
7. Confirm cookie is HttpOnly (not readable via `document.cookie`).

- [ ] **Step 7: Run frontend tests + build**

```bash
cd web && npm test && npm run build
```

Expected: PASS / build succeeds.

- [ ] **Step 8: Commit**

```bash
git add web/src/auth/AuthContext.tsx web/src/components/RequireAdmin.tsx web/src/pages/LoginPage.tsx web/src/components/Nav.tsx web/src/App.tsx web/src/main.tsx web/src/hooks/useEventFeed.tsx
git commit -m "feat: add admin login UI and route guards"
```

(Only include `useEventFeed.tsx` if modified.)

---

## Spec coverage checklist

| Spec requirement | Task |
| --- | --- |
| Guest-only Verificar | Task 4 (Nav + RequireAdmin) |
| Admin unlock via env key | Tasks 1–2 |
| JWT HTTP-only cookie | Tasks 1–2 |
| Protect documentos/eventos/alertas | Task 2 |
| Public verificacoes | Task 2 (unchanged mount) |
| `/api/auth/login|logout|me` | Task 2 |
| CORS + credentials | Tasks 2–3 |
| Login page + redirect | Task 4 |
| Secrets only on API | Task 1 (`.env` backend) |

## Self-review notes

- No TBD placeholders.
- Cookie name / error strings / role values consistent across tasks (`spdi_token`, `Chave inválida.`, `Não autorizado.`, `admin`/`guest`).
- Event feed guest 401 handled explicitly in Task 4 Step 5 to avoid breaking Verificar.

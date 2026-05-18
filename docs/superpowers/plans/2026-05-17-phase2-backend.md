# Phase 2 Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Bun+Hono+SQLite API server to Nota with GitHub OAuth and JWT auth, deployed to fly.io.

**Architecture:** Standalone `server/` directory in the repo. Frontend (SvelteKit static on GitHub Pages) stays unchanged except for two new files: `auth.svelte.ts` (user state) and `api.ts` (fetch wrapper). Backend exposes 4 routes: `/health`, `/auth/github`, `/auth/callback`, `/me`. SQLite persisted on a fly.io volume.

**Tech Stack:** Bun 1.x, Hono 4.x, bun:sqlite (built-in), hono/jwt (HS256), hono/cors, hono/cookie, Svelte 5 runes (frontend state)

---

## File Map

**New — server:**
- `server/package.json` — Bun project, hono dep, test/dev scripts
- `server/src/types.ts` — shared `AppVariables` and `User` interface
- `server/src/db/schema.ts` — `migrate(db)`, `upsertUser(db, data)`, `getUserByGithubId(db, id)`
- `server/src/lib/jwt.ts` — `signToken(payload)`, `verifyToken(token)`
- `server/src/middleware/jwt.ts` — `jwtMiddleware` — validates Bearer, sets `ctx.var.user`
- `server/src/routes/auth.ts` — `authRoutes(config)` — `/github` redirect, `/callback` exchange
- `server/src/routes/me.ts` — `meRoutes()` — `GET /me` protected by jwtMiddleware
- `server/src/index.ts` — `createApp(db)` factory + `import.meta.main` startup guard
- `server/tests/jwt.test.ts` — sign/verify roundtrip, tampered token, wrong secret
- `server/tests/db.test.ts` — upsert creates, upsert updates, no duplicate rows
- `server/tests/routes.test.ts` — integration: health, auth/github redirect, /me 401/200
- `server/Dockerfile` — oven/bun:1-alpine, copies src, runs index.ts
- `server/fly.toml` — nota-api app, port 3000, /data volume mount

**New — frontend:**
- `src/lib/state/auth.svelte.ts` — `$state` user, `init()`, `setToken()`, `logout()`, `getToken()`
- `src/lib/utils/api.ts` — `apiFetch(path, init?)` injects Bearer, calls `auth.logout()` on 401

**Modified — frontend:**
- `src/lib/components/Toolbar.svelte` — add auth button (Sign in / avatar+logout)
- `src/routes/+page.svelte` — on mount: read `?token=` from URL, call `auth.setToken()` + `auth.init()`
- `.env.local` (gitignored) — `VITE_API_URL=http://localhost:3000`

---

## Task 1: Server scaffold + health route

**Files:**
- Create: `server/package.json`
- Create: `server/src/index.ts`
- Create: `server/src/types.ts`

- [ ] **Step 1: Create server/package.json**

```json
{
  "name": "nota-api",
  "type": "module",
  "scripts": {
    "dev": "bun run --watch src/index.ts",
    "start": "bun run src/index.ts",
    "test": "bun test"
  },
  "dependencies": {
    "hono": "^4.7.0"
  }
}
```

- [ ] **Step 2: Install deps**

```bash
cd server && bun install
```

Expected: `bun.lockb` created, `node_modules/hono` present.

- [ ] **Step 3: Create server/src/types.ts**

```typescript
import type { Database } from 'bun:sqlite'

export interface User {
  id: number
  github_id: number
  login: string
  avatar_url: string | null
  created_at: string
}

export type AppVariables = {
  db: Database
  user: { sub: string; login: string }
}
```

- [ ] **Step 4: Create server/src/index.ts with health route and createApp factory**

```typescript
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { Database } from 'bun:sqlite'
import type { AppVariables } from './types'

export function createApp(db: Database): Hono<{ Variables: AppVariables }> {
  const FRONTEND_URL = process.env.FRONTEND_URL ?? 'http://localhost:5173'

  const app = new Hono<{ Variables: AppVariables }>()

  app.use('*', cors({
    origin: ['https://nota.ratlabs.tech', 'http://localhost:5173'],
    allowHeaders: ['Authorization', 'Content-Type'],
    credentials: true,
  }))

  app.use('*', async (c, next) => {
    c.set('db', db)
    await next()
  })

  app.get('/health', (c) => c.text('OK'))

  return app
}

if (import.meta.main) {
  const required = ['JWT_SECRET', 'GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET', 'FRONTEND_URL']
  for (const key of required) {
    if (!process.env[key]) {
      console.error(`Missing required env var: ${key}`)
      process.exit(1)
    }
  }
  const { migrate } = await import('./db/schema')
  const db = new Database(process.env.DB_PATH ?? '/data/nota.db')
  migrate(db)
  const app = createApp(db)
  const port = Number(process.env.PORT ?? 3000)
  Bun.serve({ fetch: app.fetch, port })
  console.log(`nota-api running on :${port}`)
}
```

- [ ] **Step 5: Smoke-test health route**

```bash
cd server
JWT_SECRET=test-secret-32-chars-xxxxxxxxxx \
GITHUB_CLIENT_ID=test \
GITHUB_CLIENT_SECRET=test \
FRONTEND_URL=http://localhost:5173 \
DB_PATH=:memory: \
bun run src/index.ts &
sleep 1
curl -s http://localhost:3000/health
kill %1
```

Expected output: `OK`

- [ ] **Step 6: Commit**

```bash
git add server/
git commit -m "feat(server): scaffold Hono app with health route"
```

---

## Task 2: DB schema + upsert

**Files:**
- Create: `server/src/db/schema.ts`
- Create: `server/tests/db.test.ts`

- [ ] **Step 1: Write failing tests**

Create `server/tests/db.test.ts`:

```typescript
import { describe, it, expect, beforeEach } from 'bun:test'
import { Database } from 'bun:sqlite'
import { migrate, upsertUser, getUserByGithubId } from '../src/db/schema'

let db: Database

beforeEach(() => {
  db = new Database(':memory:')
  migrate(db)
})

describe('migrate', () => {
  it('creates users table', () => {
    const row = db.query<{ name: string }, []>(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='users'"
    ).get([])
    expect(row?.name).toBe('users')
  })

  it('is idempotent', () => {
    expect(() => migrate(db)).not.toThrow()
  })
})

describe('upsertUser', () => {
  it('creates a new user and returns it', () => {
    const user = upsertUser(db, { github_id: 1, login: 'alice', avatar_url: 'https://example.com/a.png' })
    expect(user.github_id).toBe(1)
    expect(user.login).toBe('alice')
    expect(user.avatar_url).toBe('https://example.com/a.png')
    expect(user.id).toBeTypeOf('number')
    expect(user.created_at).toBeTypeOf('string')
  })

  it('updates login and avatar_url on conflict', () => {
    upsertUser(db, { github_id: 1, login: 'alice', avatar_url: null })
    const updated = upsertUser(db, { github_id: 1, login: 'alice2', avatar_url: 'https://example.com/b.png' })
    expect(updated.login).toBe('alice2')
    expect(updated.avatar_url).toBe('https://example.com/b.png')
    expect(updated.github_id).toBe(1)
  })

  it('does not create duplicate rows on conflict', () => {
    upsertUser(db, { github_id: 1, login: 'alice', avatar_url: null })
    upsertUser(db, { github_id: 1, login: 'alice2', avatar_url: null })
    const count = db.query<{ count: number }, []>('SELECT COUNT(*) as count FROM users').get([])!
    expect(count.count).toBe(1)
  })
})

describe('getUserByGithubId', () => {
  it('returns null for unknown user', () => {
    expect(getUserByGithubId(db, 999)).toBeNull()
  })

  it('returns user for known github_id', () => {
    upsertUser(db, { github_id: 42, login: 'bob', avatar_url: null })
    const user = getUserByGithubId(db, 42)
    expect(user?.login).toBe('bob')
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd server && bun test tests/db.test.ts
```

Expected: FAIL — `Cannot find module '../src/db/schema'`

- [ ] **Step 3: Create server/src/db/schema.ts**

```typescript
import type { Database } from 'bun:sqlite'
import type { User } from '../types'

export function migrate(db: Database): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id         INTEGER PRIMARY KEY,
      github_id  INTEGER UNIQUE NOT NULL,
      login      TEXT NOT NULL,
      avatar_url TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `)
}

export function upsertUser(
  db: Database,
  data: { github_id: number; login: string; avatar_url: string | null }
): User {
  return db.query<User, [number, string, string | null]>(`
    INSERT INTO users (github_id, login, avatar_url)
    VALUES (?, ?, ?)
    ON CONFLICT (github_id) DO UPDATE SET
      login = excluded.login,
      avatar_url = excluded.avatar_url
    RETURNING *
  `).get(data.github_id, data.login, data.avatar_url)!
}

export function getUserByGithubId(db: Database, github_id: number): User | null {
  return db.query<User, [number]>(
    'SELECT * FROM users WHERE github_id = ?'
  ).get(github_id)
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd server && bun test tests/db.test.ts
```

Expected: all 6 tests PASS

- [ ] **Step 5: Commit**

```bash
git add server/src/db/ server/tests/db.test.ts
git commit -m "feat(server): add SQLite schema with migrate and upsertUser"
```

---

## Task 3: JWT sign/verify

**Files:**
- Create: `server/src/lib/jwt.ts`
- Create: `server/tests/jwt.test.ts`

- [ ] **Step 1: Write failing tests**

Create `server/tests/jwt.test.ts`:

```typescript
import { describe, it, expect, beforeAll, afterEach } from 'bun:test'
import { signToken, verifyToken } from '../src/lib/jwt'

const SECRET = 'test-secret-at-least-32-chars-longx'

beforeAll(() => {
  process.env.JWT_SECRET = SECRET
})

describe('signToken + verifyToken', () => {
  it('roundtrip: sign then verify returns correct payload', async () => {
    const token = await signToken({ sub: '12345', login: 'alice' })
    expect(typeof token).toBe('string')
    const payload = await verifyToken(token)
    expect(payload.sub).toBe('12345')
    expect(payload.login).toBe('alice')
    expect(payload.exp).toBeTypeOf('number')
  })

  it('rejects a tampered token', async () => {
    const token = await signToken({ sub: '1', login: 'a' })
    await expect(verifyToken(token + 'x')).rejects.toThrow()
  })

  it('rejects a token signed with a different secret', async () => {
    const saved = process.env.JWT_SECRET
    process.env.JWT_SECRET = 'other-secret-at-least-32-chars-longx'
    const tokenWithOtherSecret = await signToken({ sub: '1', login: 'a' })
    process.env.JWT_SECRET = saved
    await expect(verifyToken(tokenWithOtherSecret)).rejects.toThrow()
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd server && bun test tests/jwt.test.ts
```

Expected: FAIL — `Cannot find module '../src/lib/jwt'`

- [ ] **Step 3: Create server/src/lib/jwt.ts**

```typescript
import { sign, verify } from 'hono/jwt'

const SEVEN_DAYS = 7 * 24 * 60 * 60

function secret(): string {
  const s = process.env.JWT_SECRET
  if (!s) throw new Error('JWT_SECRET not set')
  return s
}

export async function signToken(payload: { sub: string; login: string }): Promise<string> {
  return sign(
    { ...payload, exp: Math.floor(Date.now() / 1000) + SEVEN_DAYS },
    secret()
  )
}

export async function verifyToken(token: string): Promise<{ sub: string; login: string; exp: number }> {
  return verify(token, secret()) as Promise<{ sub: string; login: string; exp: number }>
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd server && bun test tests/jwt.test.ts
```

Expected: all 3 tests PASS

- [ ] **Step 5: Commit**

```bash
git add server/src/lib/ server/tests/jwt.test.ts
git commit -m "feat(server): add JWT sign/verify with HS256"
```

---

## Task 4: JWT middleware

**Files:**
- Create: `server/src/middleware/jwt.ts`

*(Tested via routes integration tests in Task 7)*

- [ ] **Step 1: Create server/src/middleware/jwt.ts**

```typescript
import type { Context, Next } from 'hono'
import type { AppVariables } from '../types'
import { verifyToken } from '../lib/jwt'

export async function jwtMiddleware(
  c: Context<{ Variables: AppVariables }>,
  next: Next
): Promise<Response | void> {
  const auth = c.req.header('Authorization')
  if (!auth?.startsWith('Bearer ')) {
    return c.json({ error: 'unauthorized' }, 401)
  }
  try {
    const payload = await verifyToken(auth.slice(7))
    c.set('user', { sub: payload.sub, login: payload.login })
    await next()
  } catch {
    return c.json({ error: 'unauthorized' }, 401)
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add server/src/middleware/
git commit -m "feat(server): add JWT bearer middleware"
```

---

## Task 5: Auth routes

**Files:**
- Create: `server/src/routes/auth.ts`

- [ ] **Step 1: Create server/src/routes/auth.ts**

```typescript
import { Hono } from 'hono'
import { getCookie, setCookie } from 'hono/cookie'
import type { AppVariables } from '../types'
import { upsertUser } from '../db/schema'
import { signToken } from '../lib/jwt'

interface AuthConfig {
  GITHUB_CLIENT_ID: string
  GITHUB_CLIENT_SECRET: string
  FRONTEND_URL: string
  API_URL: string
}

export function authRoutes(config: AuthConfig): Hono<{ Variables: AppVariables }> {
  const { GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, FRONTEND_URL, API_URL } = config
  const app = new Hono<{ Variables: AppVariables }>()

  app.get('/github', (c) => {
    const state = crypto.randomUUID()
    setCookie(c, 'oauth_state', state, {
      httpOnly: true,
      sameSite: 'Lax',
      maxAge: 600,
      path: '/',
    })
    const params = new URLSearchParams({
      client_id: GITHUB_CLIENT_ID,
      redirect_uri: `${API_URL}/auth/callback`,
      scope: 'read:user',
      state,
    })
    return c.redirect(`https://github.com/login/oauth/authorize?${params}`)
  })

  app.get('/callback', async (c) => {
    const code = c.req.query('code')
    const state = c.req.query('state')
    const cookieState = getCookie(c, 'oauth_state')

    if (!code || !state || !cookieState || state !== cookieState) {
      return c.redirect(`${FRONTEND_URL}?error=auth_failed`)
    }

    try {
      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_id: GITHUB_CLIENT_ID, client_secret: GITHUB_CLIENT_SECRET, code }),
      })
      const tokenData = await tokenRes.json() as { access_token?: string; error?: string }
      if (!tokenData.access_token || tokenData.error) {
        throw new Error('GitHub token exchange failed')
      }

      const userRes = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          Accept: 'application/vnd.github+json',
        },
      })
      if (!userRes.ok) throw new Error('GitHub user fetch failed')
      const ghUser = await userRes.json() as { id: number; login: string; avatar_url: string }

      const db = c.get('db')
      const user = upsertUser(db, {
        github_id: ghUser.id,
        login: ghUser.login,
        avatar_url: ghUser.avatar_url ?? null,
      })
      const token = await signToken({ sub: String(user.github_id), login: user.login })

      return c.redirect(`${FRONTEND_URL}?token=${token}`)
    } catch (err) {
      console.error('OAuth callback error:', err)
      return c.redirect(`${FRONTEND_URL}?error=auth_failed`)
    }
  })

  return app
}
```

- [ ] **Step 2: Commit**

```bash
git add server/src/routes/auth.ts
git commit -m "feat(server): add GitHub OAuth auth routes"
```

---

## Task 6: Me route

**Files:**
- Create: `server/src/routes/me.ts`

- [ ] **Step 1: Create server/src/routes/me.ts**

```typescript
import { Hono } from 'hono'
import type { AppVariables } from '../types'
import { jwtMiddleware } from '../middleware/jwt'
import { getUserByGithubId } from '../db/schema'

export function meRoutes(): Hono<{ Variables: AppVariables }> {
  const app = new Hono<{ Variables: AppVariables }>()

  app.get('/', jwtMiddleware, (c) => {
    const { sub } = c.get('user')
    const db = c.get('db')
    const user = getUserByGithubId(db, Number(sub))
    if (!user) return c.json({ error: 'unauthorized' }, 401)
    return c.json({
      id: user.id,
      github_id: user.github_id,
      login: user.login,
      avatar_url: user.avatar_url,
    })
  })

  return app
}
```

- [ ] **Step 2: Commit**

```bash
git add server/src/routes/me.ts
git commit -m "feat(server): add /me route with JWT protection"
```

---

## Task 7: Wire routes into index.ts + integration tests

**Files:**
- Modify: `server/src/index.ts`
- Create: `server/tests/routes.test.ts`

- [ ] **Step 1: Write failing integration tests**

Create `server/tests/routes.test.ts`:

```typescript
import { describe, it, expect, beforeAll, beforeEach } from 'bun:test'
import { Database } from 'bun:sqlite'
import { migrate, upsertUser } from '../src/db/schema'
import { createApp } from '../src/index'
import { signToken } from '../src/lib/jwt'

beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret-at-least-32-chars-longx'
  process.env.GITHUB_CLIENT_ID = 'test-client-id'
  process.env.GITHUB_CLIENT_SECRET = 'test-client-secret'
  process.env.FRONTEND_URL = 'http://localhost:5173'
  process.env.API_URL = 'http://localhost:3000'
})

let db: Database
let app: ReturnType<typeof createApp>

beforeEach(() => {
  db = new Database(':memory:')
  migrate(db)
  app = createApp(db)
})

describe('GET /health', () => {
  it('returns 200 OK', async () => {
    const res = await app.request('/health')
    expect(res.status).toBe(200)
    expect(await res.text()).toBe('OK')
  })
})

describe('GET /auth/github', () => {
  it('redirects to GitHub with correct params', async () => {
    const res = await app.request('/auth/github')
    expect(res.status).toBe(302)
    const location = res.headers.get('Location') ?? ''
    expect(location).toContain('https://github.com/login/oauth/authorize')
    expect(location).toContain('client_id=test-client-id')
    expect(location).toContain('scope=read')
    expect(location).toContain('state=')
  })
})

describe('GET /me', () => {
  it('returns 401 with no Authorization header', async () => {
    const res = await app.request('/me')
    expect(res.status).toBe(401)
    const body = await res.json() as { error: string }
    expect(body.error).toBe('unauthorized')
  })

  it('returns 401 with malformed Bearer token', async () => {
    const res = await app.request('/me', {
      headers: { Authorization: 'Bearer not.a.valid.token' },
    })
    expect(res.status).toBe(401)
  })

  it('returns 401 with no Bearer prefix', async () => {
    const token = await signToken({ sub: '1', login: 'alice' })
    const res = await app.request('/me', {
      headers: { Authorization: token },
    })
    expect(res.status).toBe(401)
  })

  it('returns 200 with user data for valid JWT', async () => {
    upsertUser(db, { github_id: 42, login: 'alice', avatar_url: 'https://example.com/a.png' })
    const token = await signToken({ sub: '42', login: 'alice' })
    const res = await app.request('/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
    expect(res.status).toBe(200)
    const body = await res.json() as { login: string; github_id: number; avatar_url: string }
    expect(body.login).toBe('alice')
    expect(body.github_id).toBe(42)
    expect(body.avatar_url).toBe('https://example.com/a.png')
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd server && bun test tests/routes.test.ts
```

Expected: FAIL — routes not wired into `createApp` yet

- [ ] **Step 3: Update server/src/index.ts to wire routes**

Replace the existing `index.ts` content:

```typescript
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { Database } from 'bun:sqlite'
import type { AppVariables } from './types'
import { authRoutes } from './routes/auth'
import { meRoutes } from './routes/me'

export function createApp(db: Database): Hono<{ Variables: AppVariables }> {
  const FRONTEND_URL = process.env.FRONTEND_URL ?? 'http://localhost:5173'
  const API_URL = process.env.API_URL ?? 'http://localhost:3000'
  const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID ?? ''
  const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET ?? ''

  const app = new Hono<{ Variables: AppVariables }>()

  app.use('*', cors({
    origin: ['https://nota.ratlabs.tech', 'http://localhost:5173'],
    allowHeaders: ['Authorization', 'Content-Type'],
    credentials: true,
  }))

  app.use('*', async (c, next) => {
    c.set('db', db)
    await next()
  })

  app.get('/health', (c) => c.text('OK'))
  app.route('/auth', authRoutes({ GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, FRONTEND_URL, API_URL }))
  app.route('/me', meRoutes())

  return app
}

if (import.meta.main) {
  const required = ['JWT_SECRET', 'GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET', 'FRONTEND_URL']
  for (const key of required) {
    if (!process.env[key]) {
      console.error(`Missing required env var: ${key}`)
      process.exit(1)
    }
  }
  const { migrate } = await import('./db/schema')
  const db = new Database(process.env.DB_PATH ?? '/data/nota.db')
  migrate(db)
  const app = createApp(db)
  const port = Number(process.env.PORT ?? 3000)
  Bun.serve({ fetch: app.fetch, port })
  console.log(`nota-api running on :${port}`)
}
```

- [ ] **Step 4: Run all server tests**

```bash
cd server && bun test
```

Expected: all tests PASS (db.test.ts: 6, jwt.test.ts: 3, routes.test.ts: 5 = 14 total)

- [ ] **Step 5: Commit**

```bash
git add server/src/index.ts server/tests/routes.test.ts
git commit -m "feat(server): wire routes into app, add integration tests"
```

---

## Task 8: Dockerfile + fly.toml

**Files:**
- Create: `server/Dockerfile`
- Create: `server/fly.toml`
- Create: `server/.dockerignore`

- [ ] **Step 1: Create server/.dockerignore**

```
node_modules
tests
*.test.ts
bun.lockb
```

Wait — we need `bun.lockb` for reproducible installs. Remove it from .dockerignore:

```
node_modules
tests
*.test.ts
```

- [ ] **Step 2: Create server/Dockerfile**

```dockerfile
FROM oven/bun:1-alpine

WORKDIR /app

COPY package.json bun.lockb* ./
RUN bun install --frozen-lockfile --production

COPY src ./src

RUN mkdir -p /data

EXPOSE 3000

CMD ["bun", "run", "src/index.ts"]
```

- [ ] **Step 3: Create server/fly.toml**

```toml
app = "nota-api"
primary_region = "iad"

[build]
  dockerfile = "Dockerfile"

[http_service]
  internal_port = 3000
  force_https = true
  auto_stop_machines = true
  auto_start_machines = true
  min_machines_running = 0

[[vm]]
  cpu_kind = "shared"
  cpus = 1
  memory_mb = 256

[[mounts]]
  source = "nota_data"
  destination = "/data"

[[http_service.checks]]
  grace_period = "10s"
  interval = "30s"
  method = "GET"
  path = "/health"
  timeout = "5s"
```

- [ ] **Step 4: Verify Dockerfile builds locally (optional)**

```bash
cd server && docker build -t nota-api-test .
```

Expected: image builds without error. Skip if Docker not available locally.

- [ ] **Step 5: Commit**

```bash
git add server/Dockerfile server/fly.toml server/.dockerignore
git commit -m "feat(server): add Dockerfile and fly.toml for fly.io deploy"
```

---

## Task 9: Frontend auth state module

**Files:**
- Create: `src/lib/state/auth.svelte.ts`

- [ ] **Step 1: Create src/lib/state/auth.svelte.ts**

Follow the same pattern as `theme.svelte.ts`: module-level `$state`, exported object with getters.

```typescript
const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3000'
const TOKEN_KEY = 'nota-jwt'

interface AuthUser {
  id: number
  github_id: number
  login: string
  avatar_url: string | null
}

const _auth = $state<{ user: AuthUser | null; loading: boolean }>({
  user: null,
  loading: false,
})

export const auth = {
  get user() { return _auth.user },
  get loading() { return _auth.loading },
  get signInUrl() { return `${API_BASE}/auth/github` },

  setToken(token: string) {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(TOKEN_KEY, token)
    }
  },

  getToken(): string | null {
    if (typeof localStorage === 'undefined') return null
    return localStorage.getItem(TOKEN_KEY)
  },

  logout() {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(TOKEN_KEY)
    }
    _auth.user = null
  },

  async init() {
    const token = this.getToken()
    if (!token) return
    _auth.loading = true
    try {
      const res = await fetch(`${API_BASE}/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        _auth.user = await res.json() as AuthUser
      } else if (res.status === 401) {
        this.logout()
      }
    } catch {
      // Server unreachable — keep token, user stays null
    } finally {
      _auth.loading = false
    }
  },
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd /path/to/nota && npm run check
```

Expected: no TypeScript errors

- [ ] **Step 3: Commit**

```bash
git add src/lib/state/auth.svelte.ts
git commit -m "feat(frontend): add auth state module with JWT storage"
```

---

## Task 10: Frontend API fetch wrapper

**Files:**
- Create: `src/lib/utils/api.ts`

- [ ] **Step 1: Create src/lib/utils/api.ts**

```typescript
import { auth } from '$lib/state/auth.svelte'

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3000'

export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const token = auth.getToken()
  const headers = new Headers(init?.headers)
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers })

  if (res.status === 401) {
    auth.logout()
  }

  return res
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npm run check
```

Expected: no errors

- [ ] **Step 3: Commit**

```bash
git add src/lib/utils/api.ts
git commit -m "feat(frontend): add apiFetch wrapper with auto Bearer injection"
```

---

## Task 11: Toolbar auth button + page.svelte token ingestion

**Files:**
- Modify: `src/lib/components/Toolbar.svelte`
- Modify: `src/routes/+page.svelte`

- [ ] **Step 1: Update Toolbar.svelte to show auth button**

In `src/lib/components/Toolbar.svelte`, add the import at the top of the `<script>` block:

```typescript
import { auth } from '$lib/state/auth.svelte';
```

In the `toolbar-right` div, add this block before the focus button (after the Import DOCX button):

```svelte
{#if auth.user}
  <span class="auth-login">{auth.user.login}</span>
  <button class="btn-secondary" onclick={auth.logout}>Sign out</button>
{:else}
  <a class="btn-secondary" href={auth.signInUrl}>Sign in with GitHub</a>
{/if}
```

Add to the `<style>` block:

```css
.auth-login {
  font-size: 0.75rem;
  color: var(--text-muted);
}
```

- [ ] **Step 2: Update +page.svelte to ingest ?token= on load**

In `src/routes/+page.svelte`, add the import at the top of the `<script>` block:

```typescript
import { auth } from '$lib/state/auth.svelte';
import { onMount } from 'svelte';
```

Add this `onMount` call inside the `<script>` block (after existing imports):

```typescript
onMount(() => {
  const params = new URLSearchParams(window.location.search)
  const token = params.get('token')
  if (token) {
    auth.setToken(token)
    // Remove token from URL without adding to history
    const url = new URL(window.location.href)
    url.searchParams.delete('token')
    url.searchParams.delete('error')
    history.replaceState({}, '', url)
  }
  auth.init()
})
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npm run check
```

Expected: no errors

- [ ] **Step 4: Run existing test suite**

```bash
npm test
```

Expected: all 39 tests still pass

- [ ] **Step 5: Commit**

```bash
git add src/lib/components/Toolbar.svelte src/routes/+page.svelte
git commit -m "feat(frontend): wire auth button into Toolbar, ingest ?token= on load"
```

---

## Task 12: Environment setup

**Files:**
- Create: `.env.local` (gitignored)
- Create: `.env.example`
- Create: `server/.env.example`

- [ ] **Step 1: Verify .gitignore covers .env.local**

```bash
grep -n '\.env' .gitignore
```

If `.env.local` is not listed, add it:

```bash
echo '.env.local' >> .gitignore
```

- [ ] **Step 2: Create .env.example for frontend**

```bash
cat > .env.example << 'EOF'
# Backend API URL — copy to .env.local and set for local dev
VITE_API_URL=http://localhost:3000
EOF
```

- [ ] **Step 3: Create .env.local for local dev**

```bash
echo 'VITE_API_URL=http://localhost:3000' > .env.local
```

- [ ] **Step 4: Create server/.env.example**

```bash
cat > server/.env.example << 'EOF'
# Required
JWT_SECRET=change-me-to-a-random-32-char-string
GITHUB_CLIENT_ID=your-github-oauth-app-client-id
GITHUB_CLIENT_SECRET=your-github-oauth-app-client-secret
FRONTEND_URL=http://localhost:5173
API_URL=http://localhost:3000

# Optional
PORT=3000
DB_PATH=./nota.db
EOF
```

- [ ] **Step 5: Verify full dev workflow**

Terminal 1:
```bash
cd server
cp /path/to/real/.env .env  # or export vars manually
JWT_SECRET=dev-secret-at-least-32-chars-longxx \
GITHUB_CLIENT_ID=your-id \
GITHUB_CLIENT_SECRET=your-secret \
FRONTEND_URL=http://localhost:5173 \
API_URL=http://localhost:3000 \
DB_PATH=./dev.db \
bun run dev
```

Terminal 2:
```bash
npm run dev
```

Open http://localhost:5173 — should see "Sign in with GitHub" button in toolbar.

- [ ] **Step 6: Commit**

```bash
git add .env.example server/.env.example .gitignore
git commit -m "chore: add env.example files for frontend and server"
```

---

## Deployment Checklist (manual steps, not automated)

Before deploying to fly.io:

1. Create GitHub OAuth App at https://github.com/settings/developers
   - Homepage URL: `https://nota.ratlabs.tech`
   - Callback URL: `https://nota-api.fly.dev/auth/callback`

2. Install flyctl: `curl -L https://fly.io/install.sh | sh`

3. Launch app (first time only):
   ```bash
   cd server && fly launch --no-deploy
   ```
   Edit `fly.toml` if the generated one differs from the spec.

4. Create the volume:
   ```bash
   fly volumes create nota_data --size 1 --region iad
   ```

5. Set secrets:
   ```bash
   fly secrets set \
     JWT_SECRET="$(openssl rand -base64 32)" \
     GITHUB_CLIENT_ID="your-id" \
     GITHUB_CLIENT_SECRET="your-secret" \
     FRONTEND_URL="https://nota.ratlabs.tech" \
     API_URL="https://nota-api.fly.dev"
   ```

6. Deploy:
   ```bash
   cd server && fly deploy
   ```

7. Verify:
   ```bash
   curl https://nota-api.fly.dev/health
   ```
   Expected: `OK`

8. Update `VITE_API_URL` in production (set in GitHub repo secrets if using CI, or update `.env.example`).

---

## Self-Review Notes

- All 4 API routes in spec (`/health`, `/auth/github`, `/auth/callback`, `/me`) are implemented.
- CSRF state cookie: set in `/auth/github`, verified in `/auth/callback`. No env var needed — generated per-request.
- Error redirect `?error=auth_failed` is handled in `/auth/callback`.
- `import.meta.main` guard prevents server startup when tests import `createApp`.
- Frontend `auth.init()` called in `onMount` — SSR safe (`typeof localStorage` check in `auth.svelte.ts`).
- `?error=auth_failed` URL param cleanup: `url.searchParams.delete('error')` included in onMount.
- `bun:sqlite` is a Bun built-in — no extra dependency needed.
- All required env vars validated at startup with descriptive exit message.

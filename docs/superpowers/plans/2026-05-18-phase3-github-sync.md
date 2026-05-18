# Phase 3: GitHub Repo Sync — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add two-way sync between Nota's localStorage notes and a dedicated `nota-notes` GitHub repo, using the user's existing GitHub OAuth token.

**Architecture:** Backend stores the GitHub access token at OAuth callback, exposes a `POST /sync` endpoint that merges local and remote `.md` files using last-write-wins on timestamps, and pushes changes to GitHub. Frontend adds a Sync button to the Toolbar that calls this endpoint and replaces local file state with the merged result.

**Tech Stack:** Bun, Hono, bun:sqlite, bun:test — server. SvelteKit 5 (Svelte runes), vitest — frontend.

---

## File Map

### Server (`server/`)
| File | Action |
|------|--------|
| `src/types.ts` | Add `github_access_token`, `github_token_scope` to `User` |
| `src/db/schema.ts` | Migration: add two columns; update `upsertUser` signature |
| `src/routes/auth.ts` | Scope → `read:user repo`; store token+scope on callback |
| `src/routes/me.ts` | Add `has_repo_scope` to response |
| `src/lib/github.ts` | New: GitHub API client (5 functions) |
| `src/routes/sync.ts` | New: `POST /sync` handler + merge logic |
| `src/index.ts` | Register `/sync` route |
| `tests/routes.test.ts` | Add sync tests; fix scope assertion |

### Frontend (`src/`)
| File | Action |
|------|--------|
| `src/lib/state/files.svelte.ts` | Add `updatedAt: number` to `FileEntry`; set in `updateContent()`, `addFile()`, `newFile()` |
| `src/lib/state/auth.svelte.ts` | Add `has_repo_scope` to `AuthUser`; expose on `auth` object |
| `src/lib/utils/sync.ts` | New: `syncNotes()` — POST /sync, returns merged `FileEntry[]` |
| `src/lib/components/Toolbar.svelte` | Add sync button (5 states) |
| `tests/files.test.ts` | Add `updatedAt` assertions |
| `tests/sync.test.ts` | New: sync utility tests |

---

## Task 1: Update `User` type and DB schema

**Files:**
- Modify: `server/src/types.ts`
- Modify: `server/src/db/schema.ts`
- Test: `server/tests/routes.test.ts` (existing db.test.ts covers migrate)

- [ ] **Step 1: Update `User` type**

Replace the contents of `server/src/types.ts`:

```typescript
import type { Database } from 'bun:sqlite'

export interface User {
  id: number
  github_id: number
  login: string
  avatar_url: string | null
  github_access_token: string | null
  github_token_scope: string | null
  created_at: string
}

export type AppVariables = {
  db: Database
  user?: { sub: string; login: string }
}
```

- [ ] **Step 2: Add migration and update `upsertUser` in `server/src/db/schema.ts`**

```typescript
import type { Database } from 'bun:sqlite'
import type { User } from '../types'

export function migrate(db: Database): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id                  INTEGER PRIMARY KEY,
      github_id           INTEGER UNIQUE NOT NULL,
      login               TEXT NOT NULL,
      avatar_url          TEXT,
      github_access_token TEXT,
      github_token_scope  TEXT,
      created_at          TEXT DEFAULT (datetime('now'))
    )
  `)
  // Safe to run on existing DBs — no-op if column exists
  try { db.run(`ALTER TABLE users ADD COLUMN github_access_token TEXT`) } catch {}
  try { db.run(`ALTER TABLE users ADD COLUMN github_token_scope TEXT`) } catch {}
}

export function upsertUser(
  db: Database,
  data: {
    github_id: number
    login: string
    avatar_url: string | null
    github_access_token: string
    github_token_scope: string
  }
): User {
  return db.query<User, [number, string, string | null, string, string]>(`
    INSERT INTO users (github_id, login, avatar_url, github_access_token, github_token_scope)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (github_id) DO UPDATE SET
      login               = excluded.login,
      avatar_url          = excluded.avatar_url,
      github_access_token = excluded.github_access_token,
      github_token_scope  = excluded.github_token_scope
    RETURNING *
  `).get(data.github_id, data.login, data.avatar_url, data.github_access_token, data.github_token_scope)!
}

export function getUserByGithubId(db: Database, github_id: number): User | null {
  return db.query<User, [number]>(
    'SELECT * FROM users WHERE github_id = ?'
  ).get(github_id)
}
```

- [ ] **Step 3: Run server tests to verify schema changes don't break anything**

```bash
cd server && bun test
```

Expected: all existing tests pass (upsertUser calls in routes.test.ts need updating — do that in Task 2).

- [ ] **Step 4: Commit**

```bash
git add server/src/types.ts server/src/db/schema.ts
git commit -m "feat(server): add github_access_token and github_token_scope to users table"
```

---

## Task 2: Update OAuth — scope, token storage, and scope test fix

**Files:**
- Modify: `server/src/routes/auth.ts`
- Modify: `server/tests/routes.test.ts` (fix scope assertion + upsertUser calls)

- [ ] **Step 1: Update `/auth/github` scope and store token+scope in callback**

Replace `server/src/routes/auth.ts`:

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
      secure: true,
      sameSite: 'Lax',
      maxAge: 600,
      path: '/',
    })
    const params = new URLSearchParams({
      client_id: GITHUB_CLIENT_ID,
      redirect_uri: `${API_URL}/auth/callback`,
      scope: 'read:user repo',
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

    setCookie(c, 'oauth_state', '', { maxAge: 0, path: '/', httpOnly: true })

    try {
      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_id: GITHUB_CLIENT_ID, client_secret: GITHUB_CLIENT_SECRET, code }),
      })
      const tokenData = await tokenRes.json() as {
        access_token?: string
        scope?: string
        error?: string
      }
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
        github_access_token: tokenData.access_token,
        github_token_scope: tokenData.scope ?? '',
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

- [ ] **Step 2: Fix scope assertion in existing test + update upsertUser calls in `server/tests/routes.test.ts`**

In `server/tests/routes.test.ts`, change line 39:
```typescript
// Old:
expect(location).toContain('scope=read')
// New:
expect(location).toContain('scope=read%3Auser+repo')
```

Also update the `upsertUser` call at line 97 to include the new required fields:
```typescript
upsertUser(db, {
  github_id: 42,
  login: 'alice',
  avatar_url: 'https://example.com/a.png',
  github_access_token: 'ghs_test_token',
  github_token_scope: 'read:user,repo',
})
```

- [ ] **Step 3: Run tests**

```bash
cd server && bun test
```

Expected: all tests pass.

- [ ] **Step 4: Commit**

```bash
git add server/src/routes/auth.ts server/tests/routes.test.ts
git commit -m "feat(server): update OAuth scope to read:user repo, store token and scope"
```

---

## Task 3: Update `/me` to include `has_repo_scope`

**Files:**
- Modify: `server/src/routes/me.ts`
- Modify: `server/tests/routes.test.ts` (update `/me` test assertion)

- [ ] **Step 1: Write failing test first**

Add to the `describe('GET /me')` block in `server/tests/routes.test.ts`:

```typescript
it('returns has_repo_scope true when scope includes repo', async () => {
  upsertUser(db, {
    github_id: 43,
    login: 'bob',
    avatar_url: null,
    github_access_token: 'ghs_token',
    github_token_scope: 'read:user,repo',
  })
  const token = await signToken({ sub: '43', login: 'bob' })
  const res = await app.request('/me', {
    headers: { Authorization: `Bearer ${token}` },
  })
  expect(res.status).toBe(200)
  const body = await res.json() as { has_repo_scope: boolean }
  expect(body.has_repo_scope).toBe(true)
})

it('returns has_repo_scope false when scope is read:user only', async () => {
  upsertUser(db, {
    github_id: 44,
    login: 'carol',
    avatar_url: null,
    github_access_token: 'ghs_token',
    github_token_scope: 'read:user',
  })
  const token = await signToken({ sub: '44', login: 'carol' })
  const res = await app.request('/me', {
    headers: { Authorization: `Bearer ${token}` },
  })
  expect(res.status).toBe(200)
  const body = await res.json() as { has_repo_scope: boolean }
  expect(body.has_repo_scope).toBe(false)
})
```

- [ ] **Step 2: Run to confirm failure**

```bash
cd server && bun test --test-name-pattern "has_repo_scope"
```

Expected: FAIL — `has_repo_scope` not in response.

- [ ] **Step 3: Update `/me` route**

Replace `server/src/routes/me.ts`:

```typescript
import { Hono } from 'hono'
import type { AppVariables } from '../types'
import { jwtMiddleware } from '../middleware/jwt'
import { getUserByGithubId } from '../db/schema'

export function meRoutes(): Hono<{ Variables: AppVariables }> {
  const app = new Hono<{ Variables: AppVariables }>()

  app.get('/', jwtMiddleware, (c) => {
    const { sub } = c.get('user')!
    const db = c.get('db')!
    const user = getUserByGithubId(db, Number(sub))
    if (!user) return c.json({ error: 'unauthorized' }, 401)
    return c.json({
      id: user.id,
      github_id: user.github_id,
      login: user.login,
      avatar_url: user.avatar_url,
      has_repo_scope: (user.github_token_scope ?? '').includes('repo'),
    })
  })

  return app
}
```

- [ ] **Step 4: Run tests**

```bash
cd server && bun test
```

Expected: all pass including new `has_repo_scope` tests.

- [ ] **Step 5: Commit**

```bash
git add server/src/routes/me.ts server/tests/routes.test.ts
git commit -m "feat(server): add has_repo_scope to /me response"
```

---

## Task 4: GitHub API client

**Files:**
- Create: `server/src/lib/github.ts`

No direct unit tests for this file — it's exercised via the sync route tests in Task 6. All functions are passed a token, making them easy to mock at the fetch boundary.

- [ ] **Step 1: Create `server/src/lib/github.ts`**

```typescript
const GH_API = 'https://api.github.com'

function ghHeaders(token: string) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  }
}

export interface GhFile {
  name: string
  content: string  // decoded (not base64)
  sha: string
  remoteCommitTime: number  // ms timestamp
}

export async function ensureRepo(token: string, login: string): Promise<void> {
  const checkRes = await fetch(`${GH_API}/repos/${login}/nota-notes`, {
    headers: ghHeaders(token),
  })
  if (checkRes.status === 404) {
    const createRes = await fetch(`${GH_API}/user/repos`, {
      method: 'POST',
      headers: { ...ghHeaders(token), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'nota-notes',
        description: 'Notes synced from Nota',
        private: true,
        auto_init: true,
      }),
    })
    if (!createRes.ok) {
      const err = await createRes.json() as { message?: string }
      throw new Error(`Failed to create nota-notes repo: ${err.message ?? createRes.status}`)
    }
  } else if (!checkRes.ok) {
    throw new Error(`Failed to check repo: ${checkRes.status}`)
  }
}

export async function listRepoFiles(token: string, login: string): Promise<Array<{ name: string; sha: string }>> {
  const res = await fetch(`${GH_API}/repos/${login}/nota-notes/contents/`, {
    headers: ghHeaders(token),
  })
  if (res.status === 404) return []  // empty repo
  if (!res.ok) throw new Error(`Failed to list repo contents: ${res.status}`)
  const items = await res.json() as Array<{ name: string; sha: string; type: string }>
  return items.filter(f => f.type === 'file' && f.name.endsWith('.md'))
}

export async function getFileWithCommitTime(
  token: string,
  login: string,
  filename: string,
  sha: string
): Promise<GhFile> {
  // Get content
  const contentRes = await fetch(`${GH_API}/repos/${login}/nota-notes/contents/${filename}`, {
    headers: ghHeaders(token),
  })
  if (!contentRes.ok) throw new Error(`Failed to get file ${filename}: ${contentRes.status}`)
  const contentData = await contentRes.json() as { content: string; sha: string }
  const content = atob(contentData.content.replace(/\n/g, ''))

  // Get last commit time for this file
  const commitRes = await fetch(
    `${GH_API}/repos/${login}/nota-notes/commits?path=${filename}&per_page=1`,
    { headers: ghHeaders(token) }
  )
  if (!commitRes.ok) throw new Error(`Failed to get commit time for ${filename}: ${commitRes.status}`)
  const commits = await commitRes.json() as Array<{ commit: { committer: { date: string } } }>
  const remoteCommitTime = commits[0]
    ? new Date(commits[0].commit.committer.date).getTime()
    : 0

  return { name: filename, content, sha, remoteCommitTime }
}

export async function putFile(
  token: string,
  login: string,
  filename: string,
  content: string,
  sha: string | null  // null for new files
): Promise<void> {
  const body: Record<string, unknown> = {
    message: `sync: update ${filename}`,
    content: btoa(unescape(encodeURIComponent(content))),
  }
  if (sha) body.sha = sha
  const res = await fetch(`${GH_API}/repos/${login}/nota-notes/contents/${filename}`, {
    method: 'PUT',
    headers: { ...ghHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const err = await res.json() as { message?: string }
    throw new Error(`Failed to put ${filename}: ${err.message ?? res.status}`)
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add server/src/lib/github.ts
git commit -m "feat(server): add GitHub API client (ensureRepo, listRepoFiles, getFileWithCommitTime, putFile)"
```

---

## Task 5: Sync route + wire into app

**Files:**
- Create: `server/src/routes/sync.ts`
- Modify: `server/src/index.ts`

- [ ] **Step 1: Create `server/src/routes/sync.ts`**

```typescript
import { Hono } from 'hono'
import type { AppVariables } from '../types'
import { jwtMiddleware } from '../middleware/jwt'
import { getUserByGithubId } from '../db/schema'
import { ensureRepo, listRepoFiles, getFileWithCommitTime, putFile } from '../lib/github'

interface NotePayload {
  name: string
  content: string
  updatedAt: number
}

export function syncRoutes(): Hono<{ Variables: AppVariables }> {
  const app = new Hono<{ Variables: AppVariables }>()

  app.post('/', jwtMiddleware, async (c) => {
    const { sub } = c.get('user')!
    const db = c.get('db')!
    const user = getUserByGithubId(db, Number(sub))
    if (!user) return c.json({ error: 'unauthorized' }, 401)

    const scope = user.github_token_scope ?? ''
    if (!scope.includes('repo')) {
      return c.json({ error: 'repo_scope_required' }, 403)
    }

    const token = user.github_access_token!
    const login = user.login

    let localNotes: NotePayload[]
    try {
      localNotes = await c.req.json() as NotePayload[]
    } catch {
      return c.json({ error: 'invalid_body' }, 400)
    }

    try {
      await ensureRepo(token, login)

      const remoteList = await listRepoFiles(token, login)
      const remoteFiles = await Promise.all(
        remoteList.map(f => getFileWithCommitTime(token, login, f.name, f.sha))
      )

      const remoteMap = new Map(remoteFiles.map(f => [f.name, f]))
      const localMap = new Map(localNotes.map(n => [n.name, n]))

      const merged: NotePayload[] = []

      // Handle all local notes
      for (const local of localNotes) {
        const remote = remoteMap.get(local.name)
        if (!remote) {
          // Local only — push to GitHub
          await putFile(token, login, local.name, local.content, null)
          merged.push(local)
        } else if (local.updatedAt >= remote.remoteCommitTime) {
          // Local is newer or same — push local, keep local
          await putFile(token, login, local.name, local.content, remote.sha)
          merged.push(local)
        } else {
          // Remote is newer — use remote content, keep remote timestamp
          merged.push({ name: local.name, content: remote.content, updatedAt: remote.remoteCommitTime })
        }
      }

      // Handle remote-only files (not in local)
      for (const remote of remoteFiles) {
        if (!localMap.has(remote.name)) {
          merged.push({ name: remote.name, content: remote.content, updatedAt: remote.remoteCommitTime })
        }
      }

      return c.json(merged)
    } catch (err) {
      console.error('Sync error:', err)
      if (err instanceof Error && err.message.includes('rate limit')) {
        return c.json({ error: 'rate_limited' }, 429)
      }
      return c.json({ error: 'github_error', message: err instanceof Error ? err.message : 'unknown' }, 502)
    }
  })

  return app
}
```

- [ ] **Step 2: Register `/sync` route in `server/src/index.ts`**

```typescript
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { Database } from 'bun:sqlite'
import type { AppVariables } from './types'
import { authRoutes } from './routes/auth'
import { meRoutes } from './routes/me'
import { syncRoutes } from './routes/sync'

export function createApp(db: Database): Hono<{ Variables: AppVariables }> {
  const FRONTEND_URL = process.env.FRONTEND_URL ?? 'http://localhost:5173'
  const API_URL = process.env.API_URL ?? 'http://localhost:3000'
  const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID ?? ''
  const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET ?? ''

  const app = new Hono<{ Variables: AppVariables }>()

  app.use('*', cors({
    origin: ['https://nota.ratlabs.tech', FRONTEND_URL],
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
  app.route('/sync', syncRoutes())

  return app
}

if (import.meta.main) {
  const required = ['JWT_SECRET', 'GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET', 'FRONTEND_URL', 'API_URL']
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

- [ ] **Step 3: Run tests (sync tests not yet written, but existing tests must still pass)**

```bash
cd server && bun test
```

Expected: all existing tests pass.

- [ ] **Step 4: Commit**

```bash
git add server/src/routes/sync.ts server/src/index.ts
git commit -m "feat(server): add POST /sync route with GitHub two-way merge"
```

---

## Task 6: Server sync tests

**Files:**
- Modify: `server/tests/routes.test.ts`

The sync route calls GitHub API functions from `src/lib/github.ts`. Mock these at the module level using `bun:test` mock utilities.

- [ ] **Step 1: Add sync tests to `server/tests/routes.test.ts`**

Add at the top of the file, after existing imports:

```typescript
import { mock } from 'bun:test'

// Mock GitHub API functions used by the sync route
const mockEnsureRepo = mock(async (_token: string, _login: string) => {})
const mockListRepoFiles = mock(async (_token: string, _login: string) => [] as Array<{ name: string; sha: string }>)
const mockGetFileWithCommitTime = mock(async (_token: string, _login: string, name: string, sha: string) => ({
  name,
  content: '',
  sha,
  remoteCommitTime: 0,
}))
const mockPutFile = mock(async (_token: string, _login: string, _name: string, _content: string, _sha: string | null) => {})

mock.module('../src/lib/github', () => ({
  ensureRepo: mockEnsureRepo,
  listRepoFiles: mockListRepoFiles,
  getFileWithCommitTime: mockGetFileWithCommitTime,
  putFile: mockPutFile,
}))
```

Then add a new describe block at the bottom of the file:

```typescript
describe('POST /sync', () => {
  function makeUser(overrides: Partial<{ github_token_scope: string; github_access_token: string }> = {}) {
    upsertUser(db, {
      github_id: 100,
      login: 'syncuser',
      avatar_url: null,
      github_access_token: overrides.github_access_token ?? 'ghs_token',
      github_token_scope: overrides.github_token_scope ?? 'read:user,repo',
    })
  }

  async function makeToken() {
    return signToken({ sub: '100', login: 'syncuser' })
  }

  beforeEach(() => {
    mockEnsureRepo.mockReset()
    mockListRepoFiles.mockReset()
    mockGetFileWithCommitTime.mockReset()
    mockPutFile.mockReset()
    mockListRepoFiles.mockImplementation(async () => [])
  })

  it('returns 401 with no Authorization header', async () => {
    const res = await app.request('/sync', { method: 'POST', body: '[]', headers: { 'Content-Type': 'application/json' } })
    expect(res.status).toBe(401)
  })

  it('returns 403 when user lacks repo scope', async () => {
    makeUser({ github_token_scope: 'read:user' })
    const token = await makeToken()
    const res = await app.request('/sync', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: '[]',
    })
    expect(res.status).toBe(403)
    const body = await res.json() as { error: string }
    expect(body.error).toBe('repo_scope_required')
  })

  it('pushes local-only file to GitHub and returns it', async () => {
    makeUser()
    const token = await makeToken()
    mockListRepoFiles.mockImplementation(async () => [])
    const payload = [{ name: 'hello.md', content: '# Hi', updatedAt: 1000 }]
    const res = await app.request('/sync', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    expect(res.status).toBe(200)
    expect(mockPutFile).toHaveBeenCalledTimes(1)
    const body = await res.json() as typeof payload
    expect(body[0].name).toBe('hello.md')
    expect(body[0].content).toBe('# Hi')
  })

  it('returns remote-only file without pushing', async () => {
    makeUser()
    const token = await makeToken()
    mockListRepoFiles.mockImplementation(async () => [{ name: 'remote.md', sha: 'abc' }])
    mockGetFileWithCommitTime.mockImplementation(async (_t, _l, name, sha) => ({
      name, sha, content: '# Remote', remoteCommitTime: 2000,
    }))
    const res = await app.request('/sync', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: '[]',
    })
    expect(res.status).toBe(200)
    expect(mockPutFile).not.toHaveBeenCalled()
    const body = await res.json() as Array<{ name: string; content: string }>
    expect(body[0].name).toBe('remote.md')
    expect(body[0].content).toBe('# Remote')
  })

  it('local newer: pushes local and returns local content', async () => {
    makeUser()
    const token = await makeToken()
    mockListRepoFiles.mockImplementation(async () => [{ name: 'note.md', sha: 'sha1' }])
    mockGetFileWithCommitTime.mockImplementation(async (_t, _l, name, sha) => ({
      name, sha, content: '# Old', remoteCommitTime: 500,
    }))
    const payload = [{ name: 'note.md', content: '# New', updatedAt: 1000 }]
    const res = await app.request('/sync', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    expect(res.status).toBe(200)
    expect(mockPutFile).toHaveBeenCalledTimes(1)
    const body = await res.json() as typeof payload
    expect(body[0].content).toBe('# New')
  })

  it('remote newer: returns remote content without pushing', async () => {
    makeUser()
    const token = await makeToken()
    mockListRepoFiles.mockImplementation(async () => [{ name: 'note.md', sha: 'sha1' }])
    mockGetFileWithCommitTime.mockImplementation(async (_t, _l, name, sha) => ({
      name, sha, content: '# Remote Newer', remoteCommitTime: 9000,
    }))
    const payload = [{ name: 'note.md', content: '# Local Older', updatedAt: 100 }]
    const res = await app.request('/sync', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    expect(res.status).toBe(200)
    expect(mockPutFile).not.toHaveBeenCalled()
    const body = await res.json() as typeof payload
    expect(body[0].content).toBe('# Remote Newer')
  })

  it('calls ensureRepo and proceeds when nota-notes does not exist', async () => {
    makeUser()
    const token = await makeToken()
    mockEnsureRepo.mockImplementation(async () => {})
    mockListRepoFiles.mockImplementation(async () => [])
    const res = await app.request('/sync', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: '[]',
    })
    expect(res.status).toBe(200)
    expect(mockEnsureRepo).toHaveBeenCalledTimes(1)
  })
})
```

- [ ] **Step 2: Run tests**

```bash
cd server && bun test
```

Expected: all tests pass including the 7 new sync tests.

- [ ] **Step 3: Commit**

```bash
git add server/tests/routes.test.ts
git commit -m "test(server): add POST /sync route tests with mocked GitHub API"
```

---

## Task 7: Frontend — add `updatedAt` to `FileEntry`

**Files:**
- Modify: `src/lib/state/files.svelte.ts`
- Modify: `tests/files.test.ts` (existing test file — add updatedAt assertions)

- [ ] **Step 1: Find the files test**

```bash
ls tests/
```

Note which file tests the files state module (likely `files.test.ts`).

- [ ] **Step 2: Add failing test for `updatedAt`**

In `tests/files.test.ts`, add:

```typescript
it('updateContent sets updatedAt to current timestamp', async () => {
  const { files } = await import('../src/lib/state/files.svelte')
  const before = Date.now()
  files.updateContent('hello')
  const after = Date.now()
  const active = files.activeFile!
  expect(active.updatedAt).toBeGreaterThanOrEqual(before)
  expect(active.updatedAt).toBeLessThanOrEqual(after)
})
```

- [ ] **Step 3: Run to confirm failure**

```bash
npm test -- --reporter=verbose 2>&1 | grep -A3 "updatedAt"
```

Expected: FAIL — `updatedAt` not on `FileEntry`.

- [ ] **Step 4: Update `src/lib/state/files.svelte.ts`**

Add `updatedAt: number` to the `FileEntry` interface and set it in `updateContent()`, `newFile()`, and `addFile()`. Full updated file:

```typescript
import { nanoid } from '$lib/utils/nanoid';

export interface FileEntry {
  id: string;
  name: string;
  content: string;
  handle: FileSystemFileHandle | null;
  dirty: boolean;
  updatedAt: number;
}

const STORAGE_KEY = 'nota-files'

const initialFile: FileEntry = {
  id: nanoid(),
  name: 'untitled.md',
  content: '',
  handle: null,
  dirty: false,
  updatedAt: Date.now(),
};

function loadFromStorage(): { list: FileEntry[]; activeId: string } {
  if (typeof localStorage === 'undefined') return { list: [initialFile], activeId: initialFile.id }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { list: [initialFile], activeId: initialFile.id }
    const parsed = JSON.parse(raw) as { list: Omit<FileEntry, 'handle'>[]; activeId: string }
    const list = parsed.list.map(f => ({ ...f, handle: null, updatedAt: f.updatedAt ?? Date.now() }))
    return { list, activeId: parsed.activeId }
  } catch {
    return { list: [initialFile], activeId: initialFile.id }
  }
}

const _files = $state<{ list: FileEntry[]; activeId: string }>(loadFromStorage());

function persist() {
  if (typeof localStorage === 'undefined') return
  const serializable = {
    list: _files.list.map(({ handle: _h, ...rest }) => rest),
    activeId: _files.activeId,
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable))
}

export const files = {
  get list() { return _files.list; },
  get activeId() { return _files.activeId; },
  get activeFile(): FileEntry | undefined {
    return _files.list.find(f => f.id === _files.activeId);
  },

  newFile() {
    const f: FileEntry = { id: nanoid(), name: 'untitled.md', content: '', handle: null, dirty: false, updatedAt: Date.now() };
    _files.list.push(f);
    _files.activeId = f.id;
    persist();
  },

  setActive(id: string) {
    if (_files.list.some(f => f.id === id)) { _files.activeId = id; persist(); }
  },

  updateContent(content: string) {
    const f = _files.list.find(f => f.id === _files.activeId);
    if (f) { f.content = content; f.dirty = true; f.updatedAt = Date.now(); persist(); }
  },

  addFile(entry: Omit<FileEntry, 'id'>) {
    const f = { ...entry, id: nanoid(), updatedAt: entry.updatedAt ?? Date.now() };
    _files.list.push(f);
    _files.activeId = f.id;
    persist();
    return f.id;
  },

  setHandle(id: string, handle: FileSystemFileHandle) {
    const f = _files.list.find(f => f.id === id);
    if (f) { f.handle = handle; f.dirty = false; persist(); }
  },

  markClean(id: string) {
    const f = _files.list.find(f => f.id === id);
    if (f) { f.dirty = false; persist(); }
  },

  renameFile(id: string, name: string) {
    const f = _files.list.find(f => f.id === id);
    if (f) { f.name = name; persist(); }
  },

  replaceAll(entries: Omit<FileEntry, 'id'>[]) {
    const newList = entries.map(e => ({ ...e, id: nanoid() }))
    _files.list.length = 0
    _files.list.push(...newList)
    _files.activeId = newList[0]?.id ?? ''
    persist()
  },
};
```

- [ ] **Step 5: Run tests**

```bash
npm test
```

Expected: all 39+ tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/lib/state/files.svelte.ts tests/files.test.ts
git commit -m "feat(frontend): add updatedAt timestamp to FileEntry, set on every content change"
```

---

## Task 8: Frontend — `auth.svelte.ts` gains `has_repo_scope`

**Files:**
- Modify: `src/lib/state/auth.svelte.ts`

- [ ] **Step 1: Update `AuthUser` interface and expose `has_repo_scope`**

Replace `src/lib/state/auth.svelte.ts`:

```typescript
const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3000'
const TOKEN_KEY = 'nota-jwt'

interface AuthUser {
  id: number
  github_id: number
  login: string
  avatar_url: string | null
  has_repo_scope: boolean
}

const _auth = $state<{ user: AuthUser | null; loading: boolean; error: string | null }>({
  user: null,
  loading: false,
  error: null,
})

export const auth = {
  get user() { return _auth.user },
  get loading() { return _auth.loading },
  get error() { return _auth.error },
  get signInUrl() { return `${API_BASE}/auth/github` },
  get apiBase() { return API_BASE },

  clearError() { _auth.error = null },
  setError(msg: string | null) { _auth.error = msg },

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

Note: added `has_repo_scope: boolean` to `AuthUser` and exposed `apiBase` getter (used by `sync.ts` in Task 9).

- [ ] **Step 2: Run tests**

```bash
npm test
```

Expected: all tests pass.

- [ ] **Step 3: Commit**

```bash
git add src/lib/state/auth.svelte.ts
git commit -m "feat(frontend): add has_repo_scope to auth user state"
```

---

## Task 9: Frontend — `sync.ts` utility

**Files:**
- Create: `src/lib/utils/sync.ts`
- Create: `tests/sync.test.ts`

- [ ] **Step 1: Write failing test `tests/sync.test.ts`**

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock fetch
const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

describe('syncNotes', () => {
  beforeEach(() => {
    vi.resetModules()
    mockFetch.mockReset()
    localStorage.clear()
  })

  it('POSTs notes to /sync and returns merged list', async () => {
    localStorage.setItem('nota-jwt', 'test-token')
    const remoteResult = [{ name: 'hello.md', content: '# Hello', updatedAt: 1000 }]
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => remoteResult,
    })

    const { syncNotes } = await import('../src/lib/utils/sync')
    const localNotes = [{ name: 'hello.md', content: '# Hello', updatedAt: 1000 }]
    const result = await syncNotes(localNotes)

    expect(mockFetch).toHaveBeenCalledOnce()
    const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/sync')
    expect(options.method).toBe('POST')
    expect(options.headers).toMatchObject({ Authorization: 'Bearer test-token' })
    expect(result).toEqual(remoteResult)
  })

  it('throws SyncError with status 403 when repo scope missing', async () => {
    localStorage.setItem('nota-jwt', 'test-token')
    mockFetch.mockResolvedValueOnce({ ok: false, status: 403, json: async () => ({ error: 'repo_scope_required' }) })

    const { syncNotes, SyncError } = await import('../src/lib/utils/sync')
    await expect(syncNotes([])).rejects.toThrow(SyncError)
  })

  it('throws when no token available', async () => {
    const { syncNotes } = await import('../src/lib/utils/sync')
    await expect(syncNotes([])).rejects.toThrow('Not authenticated')
  })
})
```

- [ ] **Step 2: Run to confirm failure**

```bash
npm test -- tests/sync.test.ts
```

Expected: FAIL — `sync` module not found.

- [ ] **Step 3: Create `src/lib/utils/sync.ts`**

```typescript
import { auth } from '$lib/state/auth.svelte'

export class SyncError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string
  ) {
    super(message)
    this.name = 'SyncError'
  }
}

export interface SyncNote {
  name: string
  content: string
  updatedAt: number
}

export async function syncNotes(localNotes: SyncNote[]): Promise<SyncNote[]> {
  const token = auth.getToken()
  if (!token) throw new Error('Not authenticated')

  const res = await fetch(`${auth.apiBase}/sync`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(localNotes),
  })

  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string }
    throw new SyncError(
      body.error ?? `Sync failed with status ${res.status}`,
      res.status,
      body.error ?? 'unknown'
    )
  }

  return res.json() as Promise<SyncNote[]>
}
```

- [ ] **Step 4: Run tests**

```bash
npm test
```

Expected: all tests pass including the 3 new sync utility tests.

- [ ] **Step 5: Commit**

```bash
git add src/lib/utils/sync.ts tests/sync.test.ts
git commit -m "feat(frontend): add syncNotes utility with SyncError class"
```

---

## Task 10: Frontend — Sync button in Toolbar

**Files:**
- Modify: `src/lib/components/Toolbar.svelte`

- [ ] **Step 1: Add sync state and handler to `Toolbar.svelte`**

Add to the `<script>` section (after existing imports):

```typescript
  import { syncNotes, SyncError } from '$lib/utils/sync';
  import { files } from '$lib/state/files.svelte';

  type SyncState = 'idle' | 'syncing' | 'success' | 'error'
  let syncState = $state<SyncState>('idle')
  let syncError = $state<string | null>(null)

  async function handleSync() {
    if (syncState === 'syncing') return
    syncState = 'syncing'
    syncError = null
    try {
      const localNotes = files.list.map(f => ({
        name: f.name,
        content: f.content,
        updatedAt: f.updatedAt,
      }))
      const merged = await syncNotes(localNotes)
      // Replace file list with merged result, preserving handles for matching names
      const handleMap = new Map(files.list.map(f => [f.name, f.handle]))
      const newList = merged.map(n => ({
        name: n.name,
        content: n.content,
        updatedAt: n.updatedAt,
        handle: handleMap.get(n.name) ?? null,
        dirty: false,
      }))
      files.replaceAll(newList)
      syncState = 'success'
      setTimeout(() => { syncState = 'idle' }, 2000)
    } catch (err) {
      syncState = 'error'
      syncError = err instanceof SyncError ? err.message : 'Sync failed'
    }
  }
```

- [ ] **Step 2: Add sync button to toolbar HTML**

In the `<div class="toolbar-right">` section, add before the focus button:

```svelte
    {#if auth.user}
      {#if !auth.user.has_repo_scope}
        <span class="sync-notice">Repo access needed — <a href={auth.signInUrl} class="sync-reconnect">Reconnect</a></span>
      {:else}
        <button
          class="btn-secondary sync-btn"
          onclick={handleSync}
          disabled={syncState === 'syncing'}
          title={syncState === 'error' ? (syncError ?? 'Sync failed') : 'Sync to GitHub'}
        >
          {#if syncState === 'syncing'}
            ↻
          {:else if syncState === 'success'}
            Synced ✓
          {:else if syncState === 'error'}
            ● Sync error
          {:else}
            ↑↓ Sync
          {/if}
        </button>
      {/if}
    {/if}
```

- [ ] **Step 3: Add styles**

Add to the `<style>` block:

```css
  .sync-btn {
    min-width: 72px;
  }

  .sync-btn[title]:hover::after {
    content: attr(title);
    position: absolute;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 4px;
    padding: 0.2rem 0.4rem;
    font-size: 0.7rem;
    white-space: nowrap;
    margin-top: 1.8rem;
    z-index: 100;
  }

  .sync-notice {
    font-size: 0.75rem;
    color: var(--text-muted);
  }

  .sync-reconnect {
    color: var(--accent);
    text-decoration: none;
  }

  .sync-reconnect:hover {
    text-decoration: underline;
  }
```

- [ ] **Step 4: Run full test suite**

```bash
npm test && cd server && bun test
```

Expected: all frontend tests + all server tests pass.

- [ ] **Step 5: Build to check for TypeScript errors**

```bash
npm run build
```

Expected: build succeeds with no type errors.

- [ ] **Step 6: Commit**

```bash
git add src/lib/components/Toolbar.svelte
git commit -m "feat(frontend): add sync button to Toolbar with 5-state machine"
```

---

## Task 11: Deploy and verify

- [ ] **Step 1: Push frontend to trigger GitHub Pages deploy**

```bash
git push
```

Wait for GitHub Actions to complete (~2 min).

- [ ] **Step 2: Deploy updated server to fly.io**

```bash
cd server && fly deploy --app nota-api
```

- [ ] **Step 3: Verify health**

```bash
curl https://nota-api.fly.dev/health
```

Expected: `OK`

- [ ] **Step 4: End-to-end test**

1. Open `https://nota.ratlabs.tech`
2. Sign in with GitHub — after redirect, Toolbar should show "↑↓ Sync" button
3. Create a note, type some content
4. Click "↑↓ Sync" — button shows "↻" then "Synced ✓"
5. Visit `https://github.com/{your-login}/nota-notes` — `.md` file should appear
6. Clear localStorage, reload — click Sync again — note should pull back from GitHub

- [ ] **Step 5: Update handoff**

Run `/handoff` to save session state.

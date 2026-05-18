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
    expect(location).toContain('scope=read%3Auser+repo')
    expect(location).toContain('state=')
  })
})

describe('GET /auth/callback (CSRF failure paths)', () => {
  it('redirects with error when state cookie is missing', async () => {
    const res = await app.request('/auth/callback?code=abc&state=xyz')
    expect(res.status).toBe(302)
    const location = res.headers.get('Location') ?? ''
    expect(location).toContain('error=auth_failed')
  })

  it('redirects with error when state does not match cookie', async () => {
    // First hit /auth/github to set the state cookie
    const initRes = await app.request('/auth/github')
    const cookieHeader = initRes.headers.get('Set-Cookie') ?? ''
    // Use a wrong state value
    const res = await app.request('/auth/callback?code=abc&state=wrong-state', {
      headers: { Cookie: cookieHeader },
    })
    expect(res.status).toBe(302)
    const location = res.headers.get('Location') ?? ''
    expect(location).toContain('error=auth_failed')
  })

  it('redirects with error when code is missing', async () => {
    const res = await app.request('/auth/callback?state=xyz')
    expect(res.status).toBe(302)
    const location = res.headers.get('Location') ?? ''
    expect(location).toContain('error=auth_failed')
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

  it('returns 200 with user data for valid JWT', async () => {
    upsertUser(db, { github_id: 42, login: 'alice', avatar_url: 'https://example.com/a.png', github_access_token: 'ghs_test_token', github_token_scope: 'read:user,repo' })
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

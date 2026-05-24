import { describe, it, expect, beforeAll, beforeEach, afterEach, mock } from 'bun:test'
import { Database } from 'bun:sqlite'
import { migrate, upsertUser } from '../src/db/schema'
import { createApp } from '../src/index'
import { signToken } from '../src/lib/jwt'

const mockEnsureRepo = mock(async (_token: string, _login: string) => {})
const mockListRepoFiles = mock(async (_token: string, _login: string): Promise<Array<{ name: string; sha: string }>> => [])
const mockGetFileWithCommitTime = mock(async (_token: string, _login: string, name: string, sha: string) => ({
  name,
  content: '',
  sha,
  remoteCommitTime: 0,
}))
const mockPutFile = mock(async (_token: string, _login: string, _name: string, _content: string, _sha: string | null) => {})
const mockDeleteFile = mock(async (_token: string, _login: string, _name: string) => {})

mock.module('../src/lib/github', () => ({
  ensureRepo: mockEnsureRepo,
  listRepoFiles: mockListRepoFiles,
  getFileWithCommitTime: mockGetFileWithCommitTime,
  putFile: mockPutFile,
  deleteFile: mockDeleteFile,
}))

beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret-at-least-32-chars-longx'
  process.env.GITHUB_CLIENT_ID = 'test-client-id'
  process.env.GITHUB_CLIENT_SECRET = 'test-client-secret'
  process.env.FRONTEND_URL = 'http://localhost:5173'
  process.env.API_URL = 'http://localhost:3000'
  // 32 bytes base64 — exercises token encryption at rest.
  process.env.TOKEN_ENC_KEY = Buffer.alloc(32, 7).toString('base64')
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

  it('defaults plan to "free" for a new user', async () => {
    upsertUser(db, { github_id: 45, login: 'dave', avatar_url: null, github_access_token: 'ghs_token', github_token_scope: 'read:user' })
    const token = await signToken({ sub: '45', login: 'dave' })
    const res = await app.request('/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
    expect(res.status).toBe(200)
    const body = await res.json() as { plan: string }
    expect(body.plan).toBe('free')
  })

  it('returns plan "pro" for a pro user', async () => {
    upsertUser(db, { github_id: 46, login: 'erin', avatar_url: null, github_access_token: 'ghs_token', github_token_scope: 'read:user' })
    db.run("UPDATE users SET plan = 'pro' WHERE github_id = ?", [46])
    const token = await signToken({ sub: '46', login: 'erin' })
    const res = await app.request('/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
    expect(res.status).toBe(200)
    const body = await res.json() as { plan: string }
    expect(body.plan).toBe('pro')
  })
})

describe('POST /sync', () => {
  function makeUser(overrides: Partial<{ github_token_scope: string; github_access_token: string; plan: string }> = {}) {
    upsertUser(db, {
      github_id: 100,
      login: 'syncuser',
      avatar_url: null,
      github_access_token: overrides.github_access_token ?? 'ghs_token',
      github_token_scope: overrides.github_token_scope ?? 'read:user,repo',
    })
    db.run('UPDATE users SET plan = ? WHERE github_id = ?', [overrides.plan ?? 'pro', 100])
  }

  async function makeToken() {
    return signToken({ sub: '100', login: 'syncuser' })
  }

  beforeEach(() => {
    mockEnsureRepo.mockReset()
    mockListRepoFiles.mockReset()
    mockGetFileWithCommitTime.mockReset()
    mockPutFile.mockReset()
    mockDeleteFile.mockReset()
    mockListRepoFiles.mockImplementation(async () => [])
  })

  it('returns 401 with no Authorization header', async () => {
    const res = await app.request('/sync', {
      method: 'POST',
      body: '[]',
      headers: { 'Content-Type': 'application/json' },
    })
    expect(res.status).toBe(401)
  })

  it('allows a free-plan user to sync (no Pro gate)', async () => {
    makeUser({ plan: 'free' })
    const token = await makeToken()
    mockListRepoFiles.mockImplementation(async () => [])
    const res = await app.request('/sync', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: '[]',
    })
    expect(res.status).toBe(200)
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

  it('rejects a path-traversal note with 400', async () => {
    makeUser()
    const token = await makeToken()
    const res = await app.request('/sync', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([{ name: '../evil.md', content: 'x', updatedAt: 1 }]),
    })
    expect(res.status).toBe(400)
    expect((await res.json() as { error: string }).error).toBe('invalid_path')
  })

  it('rate-limits after 60 requests in the window', async () => {
    makeUser()
    const token = await makeToken()
    mockListRepoFiles.mockImplementation(async () => [])
    let last = 200
    for (let i = 0; i < 61; i++) {
      const res = await app.request('/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: '[]',
      })
      last = res.status
    }
    expect(last).toBe(429)
  })

  it('still returns readable files when one remote file fails to fetch', async () => {
    makeUser()
    const token = await makeToken()
    mockListRepoFiles.mockImplementation(async () => [
      { name: 'good.md', sha: 'g' },
      { name: 'bad.md', sha: 'b' },
    ])
    mockGetFileWithCommitTime.mockImplementation(async (_t, _l, name: string, sha: string) => {
      if (name === 'bad.md') throw new Error('boom')
      return { name, content: '# Good', sha, remoteCommitTime: 5 }
    })
    const res = await app.request('/sync', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: '[]',
    })
    expect(res.status).toBe(200)
    const body = await res.json() as Array<{ name: string }>
    expect(body.map(n => n.name)).toContain('good.md')
    expect(body.map(n => n.name)).not.toContain('bad.md')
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

  it('pushes a foldered note to its subdirectory path', async () => {
    makeUser()
    const token = await makeToken()
    mockListRepoFiles.mockImplementation(async () => [])
    const payload = [{ name: 'note.md', folder: 'Work', content: '# Hi', updatedAt: 1000 }]
    const res = await app.request('/sync', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    expect(res.status).toBe(200)
    expect(mockPutFile).toHaveBeenCalledTimes(1)
    // putFile(token, login, path, content, sha) — path is arg index 2
    expect(mockPutFile.mock.calls[0][2]).toBe('Work/note.md')
    const body = await res.json() as Array<{ name: string; folder: string | null }>
    expect(body[0]).toMatchObject({ name: 'note.md', folder: 'Work' })
  })

  it('deletes the stale root copy when a note moved into a folder', async () => {
    makeUser()
    const token = await makeToken()
    // Remote still has the pre-move copy at root; local now files it under Work.
    mockListRepoFiles.mockImplementation(async () => [{ name: 'note.md', sha: 'old' }])
    mockGetFileWithCommitTime.mockImplementation(async (_t, _l, name, sha) => ({
      name, sha, content: '# old', remoteCommitTime: 10,
    }))
    const payload = [{ name: 'note.md', folder: 'Work', content: '# new', updatedAt: 9999 }]
    const res = await app.request('/sync', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    expect(res.status).toBe(200)
    expect(mockPutFile.mock.calls[0][2]).toBe('Work/note.md')   // pushed to subdir
    expect(mockDeleteFile).toHaveBeenCalledTimes(1)
    expect(mockDeleteFile.mock.calls[0][2]).toBe('note.md')      // stale root removed
    const body = await res.json() as Array<{ name: string; folder: string | null }>
    // Only the foldered note remains — no duplicate unfiled copy.
    expect(body).toHaveLength(1)
    expect(body[0]).toMatchObject({ name: 'note.md', folder: 'Work' })
  })

  it('splits a remote subdirectory path into name + folder', async () => {
    makeUser()
    const token = await makeToken()
    mockListRepoFiles.mockImplementation(async () => [{ name: 'Work/remote.md', sha: 'abc' }])
    mockGetFileWithCommitTime.mockImplementation(async (_t, _l, name, sha) => ({
      name, sha, content: '# R', remoteCommitTime: 2000,
    }))
    const res = await app.request('/sync', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: '[]',
    })
    expect(res.status).toBe(200)
    const body = await res.json() as Array<{ name: string; folder: string | null; content: string }>
    expect(body[0]).toMatchObject({ name: 'remote.md', folder: 'Work', content: '# R' })
  })
})

describe('POST /export', () => {
  async function authedUser() {
    upsertUser(db, { github_id: 200, login: 'expuser', avatar_url: null, github_access_token: 'ghs_x', github_token_scope: 'read:user' })
    return signToken({ sub: '200', login: 'expuser' })
  }

  it('returns 401 without an Authorization header', async () => {
    const res = await app.request('/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: '# Hi', format: 'html' }),
    })
    expect(res.status).toBe(401)
  })

  it('rejects an invalid format with 400 when authed', async () => {
    const token = await authedUser()
    const res = await app.request('/export', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: '# Hi', format: 'bogus' }),
    })
    expect(res.status).toBe(400)
    const body = await res.json() as { error: string }
    expect(body.error).toBe('invalid_format')
  })

  it('rejects missing content with 400 when authed', async () => {
    const token = await authedUser()
    const res = await app.request('/export', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ format: 'html' }),
    })
    expect(res.status).toBe(400)
    const body = await res.json() as { error: string }
    expect(body.error).toBe('missing_content')
  })

  it('rejects oversized content with 413', async () => {
    const token = await authedUser()
    const res = await app.request('/export', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'x'.repeat(2_000_001), format: 'html' }),
    })
    expect(res.status).toBe(413)
  })
})

describe('GitHub login handoff', () => {
  it('exchanges a one-shot handoff code for a JWT, single use only', async () => {
    upsertUser(db, { github_id: 300, login: 'logiuser', avatar_url: null, github_access_token: 'ghs_y', github_token_scope: 'read:user' })
    const { createAuthHandoff } = await import('../src/db/schema')
    const code = createAuthHandoff(db, 300)

    const res = await app.request('/auth/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handoff: code }),
    })
    expect(res.status).toBe(200)
    const body = await res.json() as { token: string }
    expect(typeof body.token).toBe('string')

    // Replay must fail.
    const replay = await app.request('/auth/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handoff: code }),
    })
    expect(replay.status).toBe(401)
  })

  it('rejects an unknown handoff code with 401', async () => {
    const res = await app.request('/auth/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handoff: 'nope' }),
    })
    expect(res.status).toBe(401)
  })
})

describe('Token revocation', () => {
  it('rejects a previously valid token after logout', async () => {
    upsertUser(db, { github_id: 400, login: 'revuser', avatar_url: null, github_access_token: 'g', github_token_scope: 'read:user' })
    const token = await signToken({ sub: '400', login: 'revuser', ver: 0 })

    // Works before logout.
    let res = await app.request('/me', { headers: { Authorization: `Bearer ${token}` } })
    expect(res.status).toBe(200)

    // Logout bumps the token version.
    res = await app.request('/auth/logout', { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
    expect(res.status).toBe(200)

    // Same token is now rejected.
    res = await app.request('/me', { headers: { Authorization: `Bearer ${token}` } })
    expect(res.status).toBe(401)
  })
})

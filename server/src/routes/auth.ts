import { Hono } from 'hono'
import { getCookie, setCookie } from 'hono/cookie'
import type { AppVariables } from '../types'
import { upsertUser, createAuthHandoff, consumeAuthHandoff, getUserByGithubId, bumpTokenVersion } from '../db/schema'
import { signToken } from '../lib/jwt'
import { rateLimit, clientIp } from '../middleware/ratelimit'
import { jwtMiddleware, userMiddleware } from '../middleware/jwt'

interface AuthConfig {
  GITHUB_CLIENT_ID: string
  GITHUB_CLIENT_SECRET: string
  FRONTEND_URL: string
  API_URL: string
}

export function authRoutes(config: AuthConfig): Hono<{ Variables: AppVariables }> {
  const { GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, FRONTEND_URL, API_URL } = config
  const app = new Hono<{ Variables: AppVariables }>()

  // Per-IP limit on the unauthenticated auth endpoints to blunt abuse / brute
  // force of the callback and handoff exchange.
  const authLimiter = rateLimit({ limit: 30, windowMs: 60_000, key: clientIp })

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

  app.get('/callback', authLimiter, async (c) => {
    const code = c.req.query('code')
    const state = c.req.query('state')
    const cookieState = getCookie(c, 'oauth_state')

    if (!code || !state || !cookieState || state !== cookieState) {
      return c.redirect(`${FRONTEND_URL}?error=auth_failed`)
    }

    // Clear the used state cookie
    setCookie(c, 'oauth_state', '', { maxAge: 0, path: '/', httpOnly: true })

    try {
      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_id: GITHUB_CLIENT_ID, client_secret: GITHUB_CLIENT_SECRET, code }),
      })
      const tokenData = await tokenRes.json() as { access_token?: string; scope?: string; error?: string }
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
      // Hand off via a one-shot code rather than putting the JWT in the URL
      // (which would leak through history, Referer, and logs).
      const handoff = createAuthHandoff(db, user.github_id)
      return c.redirect(`${FRONTEND_URL}?session=${handoff}`)
    } catch (err) {
      console.error('OAuth callback error:', err)
      return c.redirect(`${FRONTEND_URL}?error=auth_failed`)
    }
  })

  // Exchange a one-shot handoff code for the session JWT. Called by the
  // frontend right after the login redirect.
  app.post('/exchange', authLimiter, async (c) => {
    let body: { handoff?: string }
    try {
      body = await c.req.json() as { handoff?: string }
    } catch {
      return c.json({ error: 'invalid_json' }, 400)
    }
    if (!body.handoff) return c.json({ error: 'missing_handoff' }, 400)

    const db = c.get('db')
    const github_id = consumeAuthHandoff(db, body.handoff)
    if (github_id == null) return c.json({ error: 'invalid_handoff' }, 401)

    const user = getUserByGithubId(db, github_id)
    if (!user) return c.json({ error: 'invalid_handoff' }, 401)

    const token = await signToken({ sub: String(user.github_id), login: user.login, ver: user.token_version })
    return c.json({ token })
  })

  // Server-side logout: bump the user's token version so every outstanding JWT
  // (including this one) is rejected on its next request.
  app.post('/logout', jwtMiddleware, userMiddleware, (c) => {
    const db = c.get('db')
    const user = c.get('dbUser')!
    bumpTokenVersion(db, user.github_id)
    return c.json({ ok: true })
  })

  return app
}

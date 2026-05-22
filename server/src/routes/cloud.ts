// Cloud provider OAuth + file proxy. One router covers Dropbox, Google
// Drive, OneDrive, and Bitbucket; the provider-specific bits live in
// ../cloud/. Frontend hits these endpoints from the Sidebar.

import { Hono } from 'hono'
import { getCookie, setCookie } from 'hono/cookie'
import type { AppVariables } from '../types'
import { jwtMiddleware, userMiddleware } from '../middleware/jwt'
import {
  getConnectedAccount, upsertConnectedAccount, deleteConnectedAccount,
  getUserById, createLinkToken, consumeLinkToken,
  type CloudProvider,
} from '../db/schema'
import { PROVIDERS, loadProviderCreds, refreshAccessToken } from '../cloud/providers'
import { dropboxList, dropboxDownload, dropboxUpload } from '../cloud/dropbox'
import { driveList, driveDownload, driveUpload } from '../cloud/gdrive'
import { onedriveList, onedriveDownload, onedriveUpload } from '../cloud/onedrive'
import {
  bitbucketListRepos, bitbucketList, bitbucketDownload, bitbucketUpload,
} from '../cloud/bitbucket'

const SUPPORTED: CloudProvider[] = ['dropbox', 'google', 'onedrive', 'bitbucket']

function isSupported(p: string): p is CloudProvider {
  return (SUPPORTED as string[]).includes(p)
}

interface CloudConfig {
  FRONTEND_URL: string
  API_URL: string
}

export function cloudRoutes(config: CloudConfig): Hono<{ Variables: AppVariables }> {
  const { FRONTEND_URL, API_URL } = config
  const app = new Hono<{ Variables: AppVariables }>()

  // ──────────────────────────────────────────────────────────────────────
  // OAuth: /cloud/:provider/start  + /cloud/:provider/callback
  // ──────────────────────────────────────────────────────────────────────

  // The frontend POSTs here (with Authorization: Bearer <JWT>) to mint a
  // one-shot launch token. The JWT never leaves the Authorization header.
  app.post('/:provider/link-token', jwtMiddleware, userMiddleware, (c) => {
    const provider = c.req.param('provider')
    if (!isSupported(provider)) return c.json({ error: 'unknown_provider' }, 404)

    const creds = loadProviderCreds(provider)
    if (!creds) return c.json({ error: 'provider_not_configured' }, 503)

    const db = c.get('db')!
    const user = c.get('dbUser')!
    const launch = createLinkToken(db, user.id, provider)
    return c.json({ url: `${API_URL}/cloud/${provider}/start?launch=${launch}` })
  })

  app.get('/:provider/start', async (c) => {
    const provider = c.req.param('provider')
    if (!isSupported(provider)) return c.json({ error: 'unknown_provider' }, 404)

    const creds = loadProviderCreds(provider)
    if (!creds) return c.json({ error: 'provider_not_configured' }, 503)

    // Identity is bound to a single-use launch token (~60 s TTL) — keeps the
    // session JWT out of access logs and browser history.
    const launch = c.req.query('launch')
    if (!launch) return c.redirect(`${FRONTEND_URL}?cloud=error&provider=${provider}`)
    const db = c.get('db')!
    const user_id = consumeLinkToken(db, launch, provider)
    if (!user_id) return c.redirect(`${FRONTEND_URL}?cloud=error&provider=${provider}`)

    const state = crypto.randomUUID()
    // Cookie carries the state + the user_id we expect on callback.
    setCookie(c, `cloud_state_${provider}`, `${state}|${user_id}`, {
      httpOnly: true,
      secure: true,
      sameSite: 'Lax',
      maxAge: 600,
      path: '/',
    })

    const cfg = PROVIDERS[provider]
    const params = new URLSearchParams({
      client_id: creds.clientId,
      redirect_uri: `${API_URL}/cloud/${provider}/callback`,
      response_type: 'code',
      scope: cfg.scope,
      state,
      ...(cfg.extraAuthParams ?? {}),
    })
    return c.redirect(`${cfg.authorizeUrl}?${params}`)
  })

  app.get('/:provider/callback', async (c) => {
    const provider = c.req.param('provider')
    if (!isSupported(provider)) return c.json({ error: 'unknown_provider' }, 404)

    const code = c.req.query('code')
    const stateParam = c.req.query('state')
    const cookie = getCookie(c, `cloud_state_${provider}`)
    if (!code || !stateParam || !cookie) {
      return c.redirect(`${FRONTEND_URL}?cloud=error&provider=${provider}`)
    }

    const [state, userIdStr] = cookie.split('|', 2)
    const linkedUserId = Number(userIdStr)
    if (state !== stateParam || !Number.isFinite(linkedUserId) || linkedUserId <= 0) {
      return c.redirect(`${FRONTEND_URL}?cloud=error&provider=${provider}`)
    }

    setCookie(c, `cloud_state_${provider}`, '', { maxAge: 0, path: '/', httpOnly: true })

    const creds = loadProviderCreds(provider)
    if (!creds) return c.redirect(`${FRONTEND_URL}?cloud=error&provider=${provider}`)

    const cfg = PROVIDERS[provider]
    const tokenBody = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: `${API_URL}/cloud/${provider}/callback`,
    })
    const tokenHeaders: Record<string, string> = {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    }
    if (cfg.tokenAuth === 'basic') {
      tokenHeaders.Authorization =
        'Basic ' + Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64')
    } else {
      tokenBody.set('client_id', creds.clientId)
      tokenBody.set('client_secret', creds.clientSecret)
    }

    try {
      const res = await fetch(cfg.tokenUrl, {
        method: 'POST',
        headers: tokenHeaders,
        body: tokenBody.toString(),
      })
      if (!res.ok) throw new Error(`token exchange ${res.status}`)
      const data = await res.json() as {
        access_token: string
        refresh_token?: string
        expires_in?: number
        scope?: string
      }
      if (!data.access_token) throw new Error('no access_token')

      let accountId: string | null = null
      try {
        accountId = (await cfg.fetchAccountId?.(data.access_token)) ?? null
      } catch {
        accountId = null
      }

      const db = c.get('db')!
      const user = getUserById(db, linkedUserId)
      if (!user) return c.redirect(`${FRONTEND_URL}?cloud=error&provider=${provider}`)

      upsertConnectedAccount(db, {
        user_id: user.id,
        provider,
        access_token: data.access_token,
        refresh_token: data.refresh_token ?? null,
        account_id: accountId,
        scope: data.scope ?? null,
        expires_at: data.expires_in ? Math.floor(Date.now() / 1000) + data.expires_in : null,
      })
      return c.redirect(`${FRONTEND_URL}?cloud=connected&provider=${provider}`)
    } catch (err) {
      console.error('Cloud callback error:', err)
      return c.redirect(`${FRONTEND_URL}?cloud=error&provider=${provider}`)
    }
  })

  // ──────────────────────────────────────────────────────────────────────
  // Authenticated API surface — list, download, upload, disconnect.
  // ──────────────────────────────────────────────────────────────────────

  // Resolves the live access token for the connected account, refreshing it
  // first if it has expired (or is within 60 s of expiring). Relies on
  // userMiddleware having set dbUser. Returns a Response on any failure path.
  async function withAccount(
    c: Parameters<Parameters<typeof app['get']>[1]>[0],
    provider: CloudProvider,
  ): Promise<{ token: string } | Response> {
    const db = c.get('db')!
    const user = c.get('dbUser')!
    const acct = getConnectedAccount(db, user.id, provider)
    if (!acct) return c.json({ error: 'not_connected' }, 412)

    const now = Math.floor(Date.now() / 1000)
    if (acct.expires_at && acct.expires_at - 60 <= now) {
      if (!acct.refresh_token) return c.json({ error: 'reauth_required' }, 412)
      const creds = loadProviderCreds(provider)
      if (!creds) return c.json({ error: 'provider_not_configured' }, 503)
      try {
        const refreshed = await refreshAccessToken(provider, acct.refresh_token, creds)
        upsertConnectedAccount(db, {
          user_id: user.id,
          provider,
          access_token: refreshed.access_token,
          refresh_token: refreshed.refresh_token ?? acct.refresh_token,
          account_id: acct.account_id,
          scope: refreshed.scope ?? acct.scope,
          expires_at: refreshed.expires_in ? now + refreshed.expires_in : null,
        })
        return { token: refreshed.access_token }
      } catch (err) {
        console.error('Token refresh failed:', err)
        return c.json({ error: 'reauth_required' }, 412)
      }
    }
    return { token: acct.access_token }
  }

  app.get('/:provider/list', jwtMiddleware, userMiddleware, async (c) => {
    const provider = c.req.param('provider')
    if (!isSupported(provider)) return c.json({ error: 'unknown_provider' }, 404)
    const acct = await withAccount(c, provider)
    if (acct instanceof Response) return acct

    try {
      if (provider === 'dropbox') return c.json({ files: await dropboxList(acct.token) })
      if (provider === 'google') return c.json({ files: await driveList(acct.token) })
      if (provider === 'onedrive') return c.json({ files: await onedriveList(acct.token) })
      if (provider === 'bitbucket') {
        const repo = c.req.query('repo')
        const branch = c.req.query('branch') ?? 'main'
        if (!repo) return c.json({ repos: await bitbucketListRepos(acct.token) })
        if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return c.json({ error: 'invalid_repo' }, 400)
        return c.json({ files: await bitbucketList(acct.token, repo, branch) })
      }
    } catch (err) {
      return c.json({ error: 'cloud_error', message: (err as Error).message }, 502)
    }
    return c.json({ error: 'unknown_provider' }, 404)
  })

  app.get('/:provider/file', jwtMiddleware, userMiddleware, async (c) => {
    const provider = c.req.param('provider')
    if (!isSupported(provider)) return c.json({ error: 'unknown_provider' }, 404)
    const path = c.req.query('path')
    if (!path) return c.json({ error: 'missing_path' }, 400)
    const acct = await withAccount(c, provider)
    if (acct instanceof Response) return acct

    try {
      let content = ''
      if (provider === 'dropbox') content = await dropboxDownload(acct.token, path)
      else if (provider === 'google') content = await driveDownload(acct.token, path)
      else if (provider === 'onedrive') content = await onedriveDownload(acct.token, path)
      else if (provider === 'bitbucket') {
        const repo = c.req.query('repo')
        const branch = c.req.query('branch') ?? 'main'
        if (!repo) return c.json({ error: 'missing_repo' }, 400)
        if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return c.json({ error: 'invalid_repo' }, 400)
        content = await bitbucketDownload(acct.token, repo, branch, path)
      }
      return c.json({ content })
    } catch (err) {
      return c.json({ error: 'cloud_error', message: (err as Error).message }, 502)
    }
  })

  // 10 MB. Plain prose maxes out around ~1 MB; the headroom is for DOCX
  // imports whose embedded images mammoth.js inlines as base64.
  const MAX_UPLOAD_BYTES = 10 * 1024 * 1024

  app.put('/:provider/file', jwtMiddleware, userMiddleware, async (c) => {
    const provider = c.req.param('provider')
    if (!isSupported(provider)) return c.json({ error: 'unknown_provider' }, 404)
    let body: { filename?: string; content?: string; repo?: string; branch?: string; message?: string }
    try { body = await c.req.json() } catch { return c.json({ error: 'invalid_json' }, 400) }
    if (!body.filename || typeof body.content !== 'string') {
      return c.json({ error: 'missing_filename_or_content' }, 400)
    }
    if (new TextEncoder().encode(body.content).byteLength > MAX_UPLOAD_BYTES) {
      return c.json({ error: 'content_too_large' }, 413)
    }
    // Block path traversal in the filename — providers treat it as a path segment.
    if (body.filename.includes('..') || body.filename.startsWith('/')) {
      return c.json({ error: 'invalid_filename' }, 400)
    }
    if (provider === 'bitbucket' && body.repo && !/^[\w.-]+\/[\w.-]+$/.test(body.repo)) {
      return c.json({ error: 'invalid_repo' }, 400)
    }

    const acct = await withAccount(c, provider)
    if (acct instanceof Response) return acct

    try {
      if (provider === 'dropbox') await dropboxUpload(acct.token, body.filename, body.content)
      else if (provider === 'google') await driveUpload(acct.token, body.filename, body.content)
      else if (provider === 'onedrive') await onedriveUpload(acct.token, body.filename, body.content)
      else if (provider === 'bitbucket') {
        if (!body.repo) return c.json({ error: 'missing_repo' }, 400)
        await bitbucketUpload(
          acct.token, body.repo, body.branch ?? 'main',
          body.filename, body.content,
          body.message ?? `Update ${body.filename} via Nota`,
        )
      }
      return c.json({ ok: true })
    } catch (err) {
      return c.json({ error: 'cloud_error', message: (err as Error).message }, 502)
    }
  })

  app.delete('/:provider/link', jwtMiddleware, userMiddleware, (c) => {
    const provider = c.req.param('provider')
    if (!isSupported(provider)) return c.json({ error: 'unknown_provider' }, 404)
    const db = c.get('db')!
    const user = c.get('dbUser')!
    deleteConnectedAccount(db, user.id, provider)
    return c.json({ ok: true })
  })

  return app
}

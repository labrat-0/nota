// OAuth + API surface configuration for every supported cloud provider.
// One row per provider; the OAuth router and the per-provider API modules
// consume the matching entry.

import type { CloudProvider } from '../db/schema'

export interface ProviderConfig {
  authorizeUrl: string
  tokenUrl: string
  scope: string
  // Extra query params appended to the authorize URL beyond the defaults
  // (client_id, redirect_uri, response_type, state, scope).
  extraAuthParams?: Record<string, string>
  // Token endpoint authentication style — Dropbox accepts both basic and
  // body credentials; Google and Microsoft want the secret in the body.
  tokenAuth: 'basic' | 'body'
  // Endpoint that returns identity info for the linked account.
  // Called once after the token exchange so we can store account_id.
  fetchAccountId?(accessToken: string): Promise<string | null>
}

async function fetchDropboxAccountId(token: string): Promise<string | null> {
  const res = await fetch('https://api.dropboxapi.com/2/users/get_current_account', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) return null
  const body = await res.json() as { account_id?: string; email?: string }
  return body.account_id ?? body.email ?? null
}

async function fetchGoogleAccountId(token: string): Promise<string | null> {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) return null
  const body = await res.json() as { sub?: string; email?: string }
  return body.email ?? body.sub ?? null
}

async function fetchMicrosoftAccountId(token: string): Promise<string | null> {
  const res = await fetch('https://graph.microsoft.com/v1.0/me', {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) return null
  const body = await res.json() as { userPrincipalName?: string; id?: string }
  return body.userPrincipalName ?? body.id ?? null
}

async function fetchBitbucketAccountId(token: string): Promise<string | null> {
  const res = await fetch('https://api.bitbucket.org/2.0/user', {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) return null
  const body = await res.json() as { username?: string; uuid?: string }
  return body.username ?? body.uuid ?? null
}

export const PROVIDERS: Record<CloudProvider, ProviderConfig> = {
  dropbox: {
    authorizeUrl: 'https://www.dropbox.com/oauth2/authorize',
    tokenUrl: 'https://api.dropboxapi.com/oauth2/token',
    scope: 'files.content.write files.content.read account_info.read',
    extraAuthParams: { token_access_type: 'offline' },
    tokenAuth: 'basic',
    fetchAccountId: fetchDropboxAccountId,
  },
  google: {
    authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scope: 'https://www.googleapis.com/auth/drive.file openid email',
    extraAuthParams: { access_type: 'offline', prompt: 'consent' },
    tokenAuth: 'body',
    fetchAccountId: fetchGoogleAccountId,
  },
  onedrive: {
    authorizeUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    tokenUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    scope: 'Files.ReadWrite offline_access User.Read',
    tokenAuth: 'body',
    fetchAccountId: fetchMicrosoftAccountId,
  },
  bitbucket: {
    authorizeUrl: 'https://bitbucket.org/site/oauth2/authorize',
    tokenUrl: 'https://bitbucket.org/site/oauth2/access_token',
    scope: 'account repository repository:write',
    tokenAuth: 'basic',
    fetchAccountId: fetchBitbucketAccountId,
  },
}

export interface ProviderCreds {
  clientId: string
  clientSecret: string
}

export function loadProviderCreds(provider: CloudProvider): ProviderCreds | null {
  const upper = provider === 'google' ? 'GOOGLE' : provider.toUpperCase()
  const clientId = process.env[`${upper}_CLIENT_ID`]
  const clientSecret = process.env[`${upper}_CLIENT_SECRET`]
  if (!clientId || !clientSecret) return null
  return { clientId, clientSecret }
}

export interface RefreshResult {
  access_token: string
  refresh_token?: string
  expires_in?: number
  scope?: string
}

// Exchanges a stored refresh_token for a fresh access_token. Uses the same
// tokenAuth style (basic vs body) as the initial code exchange.
export async function refreshAccessToken(
  provider: CloudProvider,
  refreshToken: string,
  creds: ProviderCreds,
): Promise<RefreshResult> {
  const cfg = PROVIDERS[provider]
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  })
  const headers: Record<string, string> = {
    'Content-Type': 'application/x-www-form-urlencoded',
    Accept: 'application/json',
  }
  if (cfg.tokenAuth === 'basic') {
    headers.Authorization =
      'Basic ' + Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64')
  } else {
    body.set('client_id', creds.clientId)
    body.set('client_secret', creds.clientSecret)
  }

  const res = await fetch(cfg.tokenUrl, { method: 'POST', headers, body: body.toString() })
  if (!res.ok) throw new Error(`refresh failed: ${res.status}`)
  const data = await res.json() as RefreshResult
  if (!data.access_token) throw new Error('refresh returned no access_token')
  return data
}

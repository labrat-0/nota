import { loadString, saveString, removeKey } from '$lib/utils/storage'

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3000'
const TOKEN_KEY = 'nota-jwt'

export type CloudProvider = 'dropbox' | 'google' | 'onedrive' | 'bitbucket'

interface AuthUser {
  id: number
  github_id: number
  login: string
  avatar_url: string | null
  has_repo_scope: boolean
  plan: 'free' | 'pro'
  connected: Record<CloudProvider, boolean>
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
    saveString(TOKEN_KEY, token)
  },

  // Exchange a one-shot login handoff code (from the OAuth redirect) for the
  // session JWT, keeping the token out of the URL.
  async exchangeSession(handoff: string): Promise<void> {
    try {
      const res = await fetch(`${API_BASE}/auth/exchange`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handoff }),
      })
      if (res.ok) {
        const { token } = await res.json() as { token: string }
        this.setToken(token)
      } else {
        _auth.error = 'Sign in failed. Please try again.'
      }
    } catch {
      _auth.error = 'Sign in failed. Please try again.'
    }
  },

  getToken(): string | null {
    return loadString(TOKEN_KEY)
  },

  logout() {
    // Best-effort server-side revocation (invalidates this + any other token
    // for the account), then clear local state regardless of the outcome.
    const token = this.getToken()
    if (token) {
      void fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => { /* offline — local clear still happens */ })
    }
    removeKey(TOKEN_KEY)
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
        const user = await res.json() as Partial<AuthUser>
        _auth.user = {
          ...user,
          plan: user.plan ?? 'free',
          connected: {
            dropbox: !!user.connected?.dropbox,
            google: !!user.connected?.google,
            onedrive: !!user.connected?.onedrive,
            bitbucket: !!user.connected?.bitbucket,
          },
        } as AuthUser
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

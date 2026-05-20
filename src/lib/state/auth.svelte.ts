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

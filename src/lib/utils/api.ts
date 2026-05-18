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

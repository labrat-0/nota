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

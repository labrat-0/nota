import { auth } from '$lib/state/auth.svelte'
import { files } from '$lib/state/files.svelte'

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

// Push local notes to GitHub, then replace the local list with the merged
// result (preserving any FileSystemFileHandles by name). Shared by the
// Toolbar and Sidebar so the merge logic lives in exactly one place.
export async function syncAndReplace(): Promise<void> {
  const localNotes = files.list.map(f => ({
    name: f.name,
    content: f.content,
    updatedAt: f.updatedAt,
  }))
  const merged = await syncNotes(localNotes)
  const handleMap = new Map(files.list.map(f => [f.name, f.handle]))
  files.replaceAll(merged.map(n => ({
    name: n.name,
    content: n.content,
    updatedAt: n.updatedAt,
    handle: handleMap.get(n.name) ?? null,
    dirty: false,
  })))
}

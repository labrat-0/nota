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
  folder?: string | null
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
  const folderName = new Map(files.folders.map(f => [f.id, f.name]))
  const localNotes: SyncNote[] = files.list.map(f => ({
    name: f.name,
    content: f.content,
    updatedAt: f.updatedAt,
    folder: f.folderId ? (folderName.get(f.folderId) ?? null) : null,
  }))
  // Empty folders carry no file, and git cannot represent a bare directory, so
  // push a `.gitkeep` placeholder for each so the folder exists on GitHub and
  // round-trips back on the next sync.
  const usedFolderIds = new Set(files.list.map(f => f.folderId).filter(Boolean))
  for (const folder of files.folders) {
    if (!usedFolderIds.has(folder.id)) {
      localNotes.push({ name: '.gitkeep', content: '', updatedAt: Date.now(), folder: folder.name })
    }
  }
  const merged = await syncNotes(localNotes)
  const handleMap = new Map(files.list.map(f => [f.name, f.handle]))
  files.replaceFromSync(merged.map(n => ({
    name: n.name,
    content: n.content,
    updatedAt: n.updatedAt,
    handle: handleMap.get(n.name) ?? null,
    dirty: false,
    folderName: n.folder ?? null,
  })))
}

// Pull-only sync for a fresh device: send no local notes so the server returns
// every remote file (its stale-delete branch only fires for names that exist
// locally, so an empty payload never deletes), then replace the local
// workspace with the result. A no-op when the repo is empty so the pristine
// default workspace is left intact.
export async function pullFromRemote(): Promise<void> {
  const merged = await syncNotes([])
  if (merged.length === 0) return
  files.replaceFromSync(merged.map(n => ({
    name: n.name,
    content: n.content,
    updatedAt: n.updatedAt,
    handle: null,
    dirty: false,
    folderName: n.folder ?? null,
  })))
}

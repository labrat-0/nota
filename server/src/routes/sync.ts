import { Hono } from 'hono'
import type { AppVariables } from '../types'
import { jwtMiddleware, userMiddleware } from '../middleware/jwt'
import { rateLimit } from '../middleware/ratelimit'
import { ensureRepo, listRepoFiles, getFileWithCommitTime, putFile, deleteFile } from '../lib/github'

interface NotePayload {
  name: string
  content: string
  updatedAt: number
  folder?: string | null
}

// A note's repo path is "<folder>/<name>" when filed, else just "<name>".
function notePath(n: { name: string; folder?: string | null }): string {
  return n.folder ? `${n.folder}/${n.name}` : n.name
}

// Reject names/folders that could traverse out of the repo notes path. Folders
// are single-level and names are bare filenames, so neither may contain a
// slash or "..".
function isPathSafe(n: NotePayload): boolean {
  const segs = [n.folder, n.name].filter((s): s is string => !!s)
  return n.name.length > 0 && segs.every(s => !s.includes('/') && !s.includes('..'))
}

// Split a repo-relative path back into folder (single level) + name.
function splitPath(path: string): { name: string; folder: string | null } {
  const idx = path.indexOf('/')
  if (idx === -1) return { name: path, folder: null }
  return { folder: path.slice(0, idx), name: path.slice(idx + 1) }
}

export function syncRoutes(): Hono<{ Variables: AppVariables }> {
  const app = new Hono<{ Variables: AppVariables }>()

  const syncLimiter = rateLimit({ limit: 60, windowMs: 60_000, key: (c) => String(c.get('dbUser')!.id) })

  app.post('/', jwtMiddleware, userMiddleware, syncLimiter, async (c) => {
    const user = c.get('dbUser')!

    const scope = user.github_token_scope ?? ''
    if (!scope.includes('repo')) {
      return c.json({ error: 'repo_scope_required' }, 403)
    }

    const token = user.github_access_token!
    const login = user.login

    let localNotes: NotePayload[]
    try {
      localNotes = await c.req.json() as NotePayload[]
    } catch {
      return c.json({ error: 'invalid_body' }, 400)
    }

    if (!Array.isArray(localNotes) || !localNotes.every(isPathSafe)) {
      return c.json({ error: 'invalid_path' }, 400)
    }

    try {
      await ensureRepo(token, login)

      const remoteList = await listRepoFiles(token, login)
      // allSettled so one unreadable file (transient GitHub error, bad decode)
      // doesn't abort the whole sync/pull — the rest still come through.
      const settled = await Promise.allSettled(
        remoteList.map(f => getFileWithCommitTime(token, login, f.name, f.sha))
      )
      const remoteFiles = settled
        .filter((r): r is PromiseFulfilledResult<Awaited<ReturnType<typeof getFileWithCommitTime>>> => r.status === 'fulfilled')
        .map(r => r.value)
      for (const r of settled) {
        if (r.status === 'rejected') console.error('sync: skipped unreadable remote file:', r.reason)
      }

      // Key by repo path (folder/name) so the same name in two folders is distinct.
      const remoteMap = new Map(remoteFiles.map(f => [f.name, f]))  // f.name is the path
      const localMap = new Map(localNotes.map(n => [notePath(n), n]))

      const merged: NotePayload[] = []

      // Handle all local notes
      for (const local of localNotes) {
        const path = notePath(local)
        const remote = remoteMap.get(path)
        if (!remote) {
          // Local only — push to GitHub (creates the subdirectory if needed)
          await putFile(token, login, path, local.content, null)
          merged.push(local)
        } else if (local.updatedAt >= remote.remoteCommitTime) {
          // Local is newer or same — push local
          await putFile(token, login, path, local.content, remote.sha)
          merged.push(local)
        } else {
          // Remote is newer — use remote content
          merged.push({ name: local.name, folder: local.folder ?? null, content: remote.content, updatedAt: remote.remoteCommitTime })
        }
      }

      // Names present locally, regardless of folder — used to spot stale copies
      // left behind when a note was moved between folders (its old path lingers
      // on GitHub and would otherwise be pulled back as a duplicate).
      const localNames = new Set(localNotes.map(n => n.name))

      // Handle remote-only files (paths not in the current local set)
      for (const remote of remoteFiles) {
        if (localMap.has(remote.name)) continue
        const { name, folder } = splitPath(remote.name)
        if (localNames.has(name)) {
          // Same note name lives locally at a different path -> this remote
          // path is the stale pre-move copy. Remove it so the repo mirrors
          // the local folder layout.
          await deleteFile(token, login, remote.name)
        } else {
          // Genuinely remote-only -> pull it in.
          merged.push({ name, folder, content: remote.content, updatedAt: remote.remoteCommitTime })
        }
      }

      return c.json(merged)
    } catch (err) {
      console.error('Sync error:', err)
      if (err instanceof Error && err.message.includes('rate limit')) {
        return c.json({ error: 'rate_limited' }, 429)
      }
      return c.json({ error: 'github_error', message: err instanceof Error ? err.message : 'unknown' }, 502)
    }
  })

  app.delete('/:filename', jwtMiddleware, userMiddleware, async (c) => {
    const user = c.get('dbUser')!
    const filename = c.req.param('filename')

    const scope = user.github_token_scope ?? ''
    if (!scope.includes('repo')) {
      return c.json({ error: 'repo_scope_required' }, 403)
    }

    // Allow "<folder>/<name>" (single level) but block path traversal and
    // absolute/extra-deep paths.
    if (
      !filename ||
      filename.includes('..') ||
      filename.startsWith('/') ||
      (filename.match(/\//g)?.length ?? 0) > 1
    ) {
      return c.json({ error: 'invalid_filename' }, 400)
    }

    try {
      const token = user.github_access_token!
      const login = user.login
      await deleteFile(token, login, filename)
      return c.json({}, 204)
    } catch (err) {
      console.error('Delete error:', err)
      return c.json(
        { error: 'delete_failed', message: err instanceof Error ? err.message : 'unknown' },
        400
      )
    }
  })

  return app
}

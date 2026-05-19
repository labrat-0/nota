import { Hono } from 'hono'
import type { AppVariables } from '../types'
import { jwtMiddleware } from '../middleware/jwt'
import { getUserByGithubId } from '../db/schema'
import { ensureRepo, listRepoFiles, getFileWithCommitTime, putFile, deleteFile } from '../lib/github'

interface NotePayload {
  name: string
  content: string
  updatedAt: number
}

export function syncRoutes(): Hono<{ Variables: AppVariables }> {
  const app = new Hono<{ Variables: AppVariables }>()

  app.post('/', jwtMiddleware, async (c) => {
    const { sub } = c.get('user')!
    const db = c.get('db')!
    const user = getUserByGithubId(db, Number(sub))
    if (!user) return c.json({ error: 'unauthorized' }, 401)

    if ((user.plan ?? 'free') !== 'pro') {
      return c.json({ error: 'pro_required' }, 403)
    }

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

    try {
      await ensureRepo(token, login)

      const remoteList = await listRepoFiles(token, login)
      const remoteFiles = await Promise.all(
        remoteList.map(f => getFileWithCommitTime(token, login, f.name, f.sha))
      )

      const remoteMap = new Map(remoteFiles.map(f => [f.name, f]))
      const localMap = new Map(localNotes.map(n => [n.name, n]))

      const merged: NotePayload[] = []

      // Handle all local notes
      for (const local of localNotes) {
        const remote = remoteMap.get(local.name)
        if (!remote) {
          // Local only — push to GitHub
          await putFile(token, login, local.name, local.content, null)
          merged.push(local)
        } else if (local.updatedAt >= remote.remoteCommitTime) {
          // Local is newer or same — push local
          await putFile(token, login, local.name, local.content, remote.sha)
          merged.push(local)
        } else {
          // Remote is newer — use remote content
          merged.push({ name: local.name, content: remote.content, updatedAt: remote.remoteCommitTime })
        }
      }

      // Handle remote-only files
      for (const remote of remoteFiles) {
        if (!localMap.has(remote.name)) {
          merged.push({ name: remote.name, content: remote.content, updatedAt: remote.remoteCommitTime })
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

  app.delete('/:filename', jwtMiddleware, async (c) => {
    const { sub } = c.get('user')!
    const db = c.get('db')!
    const filename = c.req.param('filename')

    const user = getUserByGithubId(db, Number(sub))
    if (!user) return c.json({ error: 'unauthorized' }, 401)

    if ((user.plan ?? 'free') !== 'pro') {
      return c.json({ error: 'pro_required' }, 403)
    }

    const scope = user.github_token_scope ?? ''
    if (!scope.includes('repo')) {
      return c.json({ error: 'repo_scope_required' }, 403)
    }

    if (!filename || filename.includes('..') || filename.includes('/')) {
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

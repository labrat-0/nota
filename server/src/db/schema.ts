import type { Database } from 'bun:sqlite'
import type { User } from '../types'
import { encryptSecret, decryptSecret } from '../lib/crypto'

export function migrate(db: Database): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id                  INTEGER PRIMARY KEY,
      github_id           INTEGER UNIQUE NOT NULL,
      login               TEXT NOT NULL,
      avatar_url          TEXT,
      github_access_token TEXT,
      github_token_scope  TEXT,
      created_at          TEXT DEFAULT (datetime('now'))
    )
  `)
  // Safe to run on existing DBs — no-op if column exists
  try { db.run(`ALTER TABLE users ADD COLUMN github_access_token TEXT`) } catch {}
  try { db.run(`ALTER TABLE users ADD COLUMN github_token_scope TEXT`) } catch {}
  try { db.run(`ALTER TABLE users ADD COLUMN plan TEXT DEFAULT 'free'`) } catch {}
  // Bumped on logout to invalidate every previously-issued JWT for the user.
  try { db.run(`ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0`) } catch {}

  // Short-lived one-shot handoff codes for the GitHub login redirect, so the
  // session JWT is never placed in a URL. The frontend exchanges the code for
  // the JWT via POST /auth/exchange.
  db.run(`
    CREATE TABLE IF NOT EXISTS auth_handoffs (
      token       TEXT PRIMARY KEY,
      github_id   INTEGER NOT NULL,
      expires_at  INTEGER NOT NULL,
      used_at     INTEGER
    )
  `)
}

export function upsertUser(
  db: Database,
  data: {
    github_id: number
    login: string
    avatar_url: string | null
    github_access_token: string
    github_token_scope: string
  }
): User {
  const user = db.query<User, [number, string, string | null, string | null, string]>(`
    INSERT INTO users (github_id, login, avatar_url, github_access_token, github_token_scope)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (github_id) DO UPDATE SET
      login               = excluded.login,
      avatar_url          = excluded.avatar_url,
      github_access_token = excluded.github_access_token,
      github_token_scope  = excluded.github_token_scope
    RETURNING *
  `).get(data.github_id, data.login, data.avatar_url, encryptSecret(data.github_access_token), data.github_token_scope)!
  return decryptUser(user)
}

// Decrypt the stored GitHub token so callers always see plaintext.
function decryptUser(user: User | null): User | null {
  if (user) user.github_access_token = decryptSecret(user.github_access_token) ?? null
  return user
}

export function getUserByGithubId(db: Database, github_id: number): User | null {
  return decryptUser(db.query<User, [number]>(
    'SELECT * FROM users WHERE github_id = ?'
  ).get(github_id))
}

export function getUserById(db: Database, id: number): User | null {
  return decryptUser(db.query<User, [number]>(
    'SELECT * FROM users WHERE id = ?'
  ).get(id))
}

// Invalidate all of a user's outstanding JWTs (logout / compromise response).
export function bumpTokenVersion(db: Database, github_id: number): void {
  db.run('UPDATE users SET token_version = token_version + 1 WHERE github_id = ?', [github_id])
}

// One-shot handoff for the GitHub login redirect — see auth_handoffs table.
const AUTH_HANDOFF_TTL_SECONDS = 60

export function createAuthHandoff(db: Database, github_id: number): string {
  const token = crypto.randomUUID() + crypto.randomUUID().replaceAll('-', '')
  const expires_at = Math.floor(Date.now() / 1000) + AUTH_HANDOFF_TTL_SECONDS
  db.run(
    'INSERT INTO auth_handoffs (token, github_id, expires_at) VALUES (?, ?, ?)',
    [token, github_id, expires_at],
  )
  return token
}

// Atomically claim a handoff code: returns github_id if valid+unused+unexpired,
// otherwise null. Marks the row used so it can't be replayed.
export function consumeAuthHandoff(db: Database, token: string): number | null {
  const row = db.query<{ github_id: number; expires_at: number; used_at: number | null }, [string]>(
    'SELECT github_id, expires_at, used_at FROM auth_handoffs WHERE token = ?'
  ).get(token)
  if (!row || row.used_at != null) return null
  const now = Math.floor(Date.now() / 1000)
  if (row.expires_at < now) return null
  db.run('UPDATE auth_handoffs SET used_at = ? WHERE token = ?', [now, token])
  return row.github_id
}

import type { Database } from 'bun:sqlite'
import type { User } from '../types'

export const FREE_CREDITS = 25
export const PRO_CREDITS = 1000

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
  try { db.run(`ALTER TABLE users ADD COLUMN ai_credits INTEGER`) } catch {}
  try { db.run(`ALTER TABLE users ADD COLUMN ai_credits_reset_at TEXT`) } catch {}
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
  return db.query<User, [number, string, string | null, string, string]>(`
    INSERT INTO users (github_id, login, avatar_url, github_access_token, github_token_scope)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (github_id) DO UPDATE SET
      login               = excluded.login,
      avatar_url          = excluded.avatar_url,
      github_access_token = excluded.github_access_token,
      github_token_scope  = excluded.github_token_scope
    RETURNING *
  `).get(data.github_id, data.login, data.avatar_url, data.github_access_token, data.github_token_scope)!
}

export function getUserByGithubId(db: Database, github_id: number): User | null {
  return db.query<User, [number]>(
    'SELECT * FROM users WHERE github_id = ?'
  ).get(github_id)
}

export interface Credits {
  plan: string
  credits: number
  resetAt: string
}

function oneMonthFromNow(from: Date = new Date()): string {
  const d = new Date(from)
  d.setMonth(d.getMonth() + 1)
  return d.toISOString()
}

/**
 * Returns the user's current credit state, applying lazy monthly reset.
 * If the reset time is null or has passed, credits are refilled to the
 * plan allowance and a new reset time is persisted.
 */
export function getCredits(db: Database, github_id: number): Credits {
  const user = getUserByGithubId(db, github_id)
  if (!user) {
    throw new Error(`user not found: ${github_id}`)
  }

  const plan = user.plan ?? 'free'
  const allowance = plan === 'pro' ? PRO_CREDITS : FREE_CREDITS
  const now = new Date()
  const resetAt = user.ai_credits_reset_at

  const needsReset =
    resetAt == null ||
    user.ai_credits == null ||
    now.getTime() >= new Date(resetAt).getTime()

  if (needsReset) {
    const nextReset = oneMonthFromNow(now)
    db.run(
      'UPDATE users SET plan = ?, ai_credits = ?, ai_credits_reset_at = ? WHERE github_id = ?',
      [plan, allowance, nextReset, github_id]
    )
    return { plan, credits: allowance, resetAt: nextReset }
  }

  return { plan, credits: user.ai_credits!, resetAt: resetAt! }
}

/** Decrements the user's AI credit balance by 1. */
export function consumeCredit(db: Database, github_id: number): void {
  db.run(
    'UPDATE users SET ai_credits = ai_credits - 1 WHERE github_id = ?',
    [github_id]
  )
}

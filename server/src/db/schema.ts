import type { Database } from 'bun:sqlite'
import type { User } from '../types'

export function migrate(db: Database): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id         INTEGER PRIMARY KEY,
      github_id  INTEGER UNIQUE NOT NULL,
      login      TEXT NOT NULL,
      avatar_url TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `)
}

export function upsertUser(
  db: Database,
  data: { github_id: number; login: string; avatar_url: string | null }
): User {
  return db.query<User, [number, string, string | null]>(`
    INSERT INTO users (github_id, login, avatar_url)
    VALUES (?, ?, ?)
    ON CONFLICT (github_id) DO UPDATE SET
      login = excluded.login,
      avatar_url = excluded.avatar_url
    RETURNING *
  `).get(data.github_id, data.login, data.avatar_url)!
}

export function getUserByGithubId(db: Database, github_id: number): User | null {
  return db.query<User, [number]>(
    'SELECT * FROM users WHERE github_id = ?'
  ).get(github_id)
}

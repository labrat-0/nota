import { describe, it, expect, beforeEach } from 'bun:test'
import { Database } from 'bun:sqlite'
import { migrate, upsertUser, getUserByGithubId } from '../src/db/schema'

let db: Database

beforeEach(() => {
  db = new Database(':memory:')
  migrate(db)
})

describe('migrate', () => {
  it('creates users table', () => {
    const row = db.query<{ name: string }, []>(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='users'"
    ).get([])
    expect(row?.name).toBe('users')
  })

  it('is idempotent', () => {
    expect(() => migrate(db)).not.toThrow()
  })
})

describe('upsertUser', () => {
  it('creates a new user and returns it', () => {
    const user = upsertUser(db, { github_id: 1, login: 'alice', avatar_url: 'https://example.com/a.png' })
    expect(user.github_id).toBe(1)
    expect(user.login).toBe('alice')
    expect(user.avatar_url).toBe('https://example.com/a.png')
    expect(user.id).toBeTypeOf('number')
    expect(user.created_at).toBeTypeOf('string')
  })

  it('updates login and avatar_url on conflict', () => {
    upsertUser(db, { github_id: 1, login: 'alice', avatar_url: null })
    const updated = upsertUser(db, { github_id: 1, login: 'alice2', avatar_url: 'https://example.com/b.png' })
    expect(updated.login).toBe('alice2')
    expect(updated.avatar_url).toBe('https://example.com/b.png')
    expect(updated.github_id).toBe(1)
  })

  it('does not create duplicate rows on conflict', () => {
    upsertUser(db, { github_id: 1, login: 'alice', avatar_url: null })
    upsertUser(db, { github_id: 1, login: 'alice2', avatar_url: null })
    const count = db.query<{ count: number }, []>('SELECT COUNT(*) as count FROM users').get([])!
    expect(count.count).toBe(1)
  })
})

describe('getUserByGithubId', () => {
  it('returns null for unknown user', () => {
    expect(getUserByGithubId(db, 999)).toBeNull()
  })

  it('returns user for known github_id', () => {
    upsertUser(db, { github_id: 42, login: 'bob', avatar_url: null })
    const user = getUserByGithubId(db, 42)
    expect(user?.login).toBe('bob')
  })
})

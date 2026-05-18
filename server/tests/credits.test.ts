import { describe, it, expect, beforeEach } from 'bun:test'
import { Database } from 'bun:sqlite'
import {
  migrate,
  upsertUser,
  getUserByGithubId,
  getCredits,
  consumeCredit,
  FREE_CREDITS,
  PRO_CREDITS,
} from '../src/db/schema'

let db: Database

beforeEach(() => {
  db = new Database(':memory:')
  migrate(db)
})

function makeUser(github_id = 1) {
  upsertUser(db, { github_id, login: 'alice', avatar_url: null })
}

describe('getCredits', () => {
  it('initializes a null-column user to the free allowance', () => {
    makeUser()
    const { plan, credits, resetAt } = getCredits(db, 1)
    expect(plan).toBe('free')
    expect(credits).toBe(FREE_CREDITS)
    expect(resetAt).toBeTypeOf('string')
    // persisted
    const row = getUserByGithubId(db, 1)!
    expect(row.ai_credits).toBe(FREE_CREDITS)
    expect(row.ai_credits_reset_at).toBe(resetAt)
  })

  it('does not refill within the reset window', () => {
    makeUser()
    getCredits(db, 1)
    consumeCredit(db, 1)
    const { credits } = getCredits(db, 1)
    expect(credits).toBe(FREE_CREDITS - 1)
  })

  it('lazily refills credits when resetAt has passed', () => {
    makeUser()
    getCredits(db, 1)
    consumeCredit(db, 1)
    // force the reset time into the past
    const past = new Date(Date.now() - 1000).toISOString()
    db.run('UPDATE users SET ai_credits_reset_at = ? WHERE github_id = ?', [past, 1])

    const { credits, resetAt } = getCredits(db, 1)
    expect(credits).toBe(FREE_CREDITS)
    expect(new Date(resetAt).getTime()).toBeGreaterThan(Date.now())
  })

  it('refills pro users to the pro allowance', () => {
    makeUser()
    db.run("UPDATE users SET plan = 'pro' WHERE github_id = ?", [1])
    const { plan, credits } = getCredits(db, 1)
    expect(plan).toBe('pro')
    expect(credits).toBe(PRO_CREDITS)
  })

  it('throws for an unknown user', () => {
    expect(() => getCredits(db, 999)).toThrow()
  })
})

describe('consumeCredit', () => {
  it('decrements the credit balance by 1', () => {
    makeUser()
    getCredits(db, 1)
    consumeCredit(db, 1)
    expect(getUserByGithubId(db, 1)!.ai_credits).toBe(FREE_CREDITS - 1)
    consumeCredit(db, 1)
    expect(getUserByGithubId(db, 1)!.ai_credits).toBe(FREE_CREDITS - 2)
  })
})

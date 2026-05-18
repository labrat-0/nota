import { describe, it, expect, beforeAll } from 'bun:test'
import { signToken, verifyToken } from '../src/lib/jwt'

const SECRET = 'test-secret-at-least-32-chars-longx'

beforeAll(() => {
  process.env.JWT_SECRET = SECRET
})

describe('signToken + verifyToken', () => {
  it('roundtrip: sign then verify returns correct payload', async () => {
    const token = await signToken({ sub: '12345', login: 'alice' })
    expect(typeof token).toBe('string')
    const payload = await verifyToken(token)
    expect(payload.sub).toBe('12345')
    expect(payload.login).toBe('alice')
    expect(payload.exp).toBeTypeOf('number')
  })

  it('rejects a tampered token', async () => {
    const token = await signToken({ sub: '1', login: 'a' })
    await expect(verifyToken(token + 'x')).rejects.toThrow()
  })

  it('rejects a token signed with a different secret', async () => {
    const saved = process.env.JWT_SECRET
    process.env.JWT_SECRET = 'other-secret-at-least-32-chars-longx'
    const tokenWithOtherSecret = await signToken({ sub: '1', login: 'a' })
    process.env.JWT_SECRET = saved
    await expect(verifyToken(tokenWithOtherSecret)).rejects.toThrow()
  })
})

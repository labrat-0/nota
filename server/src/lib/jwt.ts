import { sign, verify } from 'hono/jwt'

const SEVEN_DAYS = 7 * 24 * 60 * 60

function secret(): string {
  const s = process.env.JWT_SECRET
  if (!s) throw new Error('JWT_SECRET not set')
  return s
}

export async function signToken(payload: { sub: string; login: string; ver?: number }): Promise<string> {
  return sign(
    { ...payload, ver: payload.ver ?? 0, exp: Math.floor(Date.now() / 1000) + SEVEN_DAYS },
    secret()
  )
}

export async function verifyToken(token: string): Promise<{ sub: string; login: string; ver?: number; exp: number }> {
  return verify(token, secret(), 'HS256') as Promise<{ sub: string; login: string; ver?: number; exp: number }>
}

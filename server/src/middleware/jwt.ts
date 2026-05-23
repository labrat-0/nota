import type { Context, Next } from 'hono'
import type { AppVariables } from '../types'
import { verifyToken } from '../lib/jwt'
import { getUserByGithubId } from '../db/schema'

export async function jwtMiddleware(
  c: Context<{ Variables: AppVariables }>,
  next: Next
): Promise<Response | void> {
  const auth = c.req.header('Authorization')
  if (!auth?.startsWith('Bearer ')) {
    return c.json({ error: 'unauthorized' }, 401)
  }
  try {
    const payload = await verifyToken(auth.slice(7))
    c.set('user', { sub: payload.sub, login: payload.login, ver: payload.ver ?? 0 })
    await next()
  } catch {
    return c.json({ error: 'unauthorized' }, 401)
  }
}

// Resolves the DB user for the verified JWT and stashes it on the context.
// Must run after jwtMiddleware. Routes then read c.get('dbUser') instead of
// repeating the getUserByGithubId + null-check dance.
export async function userMiddleware(
  c: Context<{ Variables: AppVariables }>,
  next: Next
): Promise<Response | void> {
  const claims = c.get('user')
  const db = c.get('db')!
  const user = claims?.sub ? getUserByGithubId(db, Number(claims.sub)) : null
  if (!user) return c.json({ error: 'unauthorized' }, 401)
  // Reject tokens issued before the last logout / revocation.
  if ((claims!.ver ?? 0) !== user.token_version) {
    return c.json({ error: 'unauthorized' }, 401)
  }
  c.set('dbUser', user)
  await next()
}

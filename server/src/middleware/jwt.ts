import type { Context, Next } from 'hono'
import type { AppVariables } from '../types'
import { verifyToken } from '../lib/jwt'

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
    c.set('user', { sub: payload.sub, login: payload.login })
    await next()
  } catch {
    return c.json({ error: 'unauthorized' }, 401)
  }
}

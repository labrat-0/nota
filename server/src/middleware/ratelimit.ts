import type { Context, Next } from 'hono'
import type { AppVariables } from '../types'

type Ctx = Context<{ Variables: AppVariables }>

// In-memory fixed-window rate limiter. `key` derives the bucket (per-user or
// per-IP); requests over `limit` within `windowMs` get a 429. Per-instance —
// fine for a single Fly machine; move to a shared store if scaled out.
export function rateLimit(opts: { limit: number; windowMs: number; key: (c: Ctx) => string }) {
  const hits = new Map<string, { count: number; resetAt: number }>()
  return async (c: Ctx, next: Next): Promise<Response | void> => {
    const k = opts.key(c)
    const now = Date.now()
    const entry = hits.get(k)
    if (!entry || now > entry.resetAt) {
      hits.set(k, { count: 1, resetAt: now + opts.windowMs })
    } else {
      entry.count += 1
      if (entry.count > opts.limit) return c.json({ error: 'rate_limited' }, 429)
    }
    await next()
  }
}

// Best-effort client IP from the Fly proxy chain, for unauthenticated routes.
export function clientIp(c: Ctx): string {
  const fwd = c.req.header('x-forwarded-for')
  return fwd?.split(',')[0]?.trim() || c.req.header('fly-client-ip') || 'unknown'
}

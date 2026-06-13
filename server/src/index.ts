import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import { Database } from 'bun:sqlite'
import type { AppVariables } from './types'
import { authRoutes } from './routes/auth'
import { meRoutes } from './routes/me'
import { syncRoutes } from './routes/sync'
import { exportRoutes } from './routes/export'

export function createApp(db: Database): Hono<{ Variables: AppVariables }> {
  const FRONTEND_URL = process.env.FRONTEND_URL ?? 'http://localhost:5173'
  const API_URL = process.env.API_URL ?? 'http://localhost:3000'
  const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID ?? ''
  const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET ?? ''

  const app = new Hono<{ Variables: AppVariables }>()

  // Request logging (method, path, status, latency) for basic observability.
  // Alerting on these is an infra concern (ship logs to a sink + alarms).
  app.use('*', logger())

  app.use('*', cors({
    origin: ['https://nota.ratlabs.tech', FRONTEND_URL],
    allowHeaders: ['Authorization', 'Content-Type'],
    credentials: true,
  }))

  app.use('*', async (c, next) => {
    c.set('db', db)
    await next()
  })

  app.get('/health', (c) => c.text('OK'))
  app.route('/auth', authRoutes({ GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, FRONTEND_URL, API_URL }))
  app.route('/me', meRoutes())
  app.route('/sync', syncRoutes())
  app.route('/export', exportRoutes())

  return app
}

if (import.meta.main) {
  const required = ['JWT_SECRET', 'GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET', 'FRONTEND_URL', 'API_URL']
  for (const key of required) {
    if (!process.env[key]) {
      console.error(`Missing required env var: ${key}`)
      process.exit(1)
    }
  }
  // A weak JWT_SECRET makes session-token forgery trivial. Require real entropy
  // (length is the actual protection) and reject only EXACT well-known
  // placeholders — a substring match would wrongly reject a strong random
  // secret that happens to contain "test", "secret", etc.
  const PLACEHOLDER_SECRETS = new Set([
    'changeme', 'change-me', 'change_me', 'placeholder',
    'secret', 'test', 'example', 'your-secret-here', 'jwt-secret',
  ])
  const jwtSecret = process.env.JWT_SECRET!
  if (jwtSecret.length < 32 || PLACEHOLDER_SECRETS.has(jwtSecret.toLowerCase())) {
    console.error('JWT_SECRET must be at least 32 chars of real entropy (no placeholder values)')
    process.exit(1)
  }
  // TOKEN_ENC_KEY is optional but, if set, must be a valid base64-encoded 32-byte
  // key — silently falling back to plaintext token storage is worse than failing loud.
  const encKey = process.env.TOKEN_ENC_KEY
  if (encKey != null && Buffer.from(encKey, 'base64').length !== 32) {
    console.error('TOKEN_ENC_KEY, when set, must be base64-encoded 32 bytes')
    process.exit(1)
  }
  if (encKey == null) {
    console.warn('TOKEN_ENC_KEY not set — GitHub OAuth tokens will be stored in plaintext')
  }
  const { migrate } = await import('./db/schema')
  const db = new Database(process.env.DB_PATH ?? '/data/nota.db')
  migrate(db)
  const app = createApp(db)
  const port = Number(process.env.PORT ?? 3000)
  Bun.serve({ fetch: app.fetch, port })
  console.log(`nota-api running on :${port}`)
}

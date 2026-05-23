import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import { Database } from 'bun:sqlite'
import type { AppVariables } from './types'
import { authRoutes } from './routes/auth'
import { meRoutes } from './routes/me'
import { syncRoutes } from './routes/sync'
import { exportRoutes } from './routes/export'
import { cloudRoutes } from './routes/cloud'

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
  app.route('/cloud', cloudRoutes({ FRONTEND_URL, API_URL }))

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
  const { migrate } = await import('./db/schema')
  const db = new Database(process.env.DB_PATH ?? '/data/nota.db')
  migrate(db)
  const app = createApp(db)
  const port = Number(process.env.PORT ?? 3000)
  Bun.serve({ fetch: app.fetch, port })
  console.log(`nota-api running on :${port}`)
}

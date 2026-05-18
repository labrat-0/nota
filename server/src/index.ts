import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { Database } from 'bun:sqlite'
import type { AppVariables } from './types'

export function createApp(db: Database): Hono<{ Variables: AppVariables }> {
  const FRONTEND_URL = process.env.FRONTEND_URL ?? 'http://localhost:5173'

  const app = new Hono<{ Variables: AppVariables }>()

  app.use('*', cors({
    origin: ['https://nota.ratlabs.tech', 'http://localhost:5173'],
    allowHeaders: ['Authorization', 'Content-Type'],
    credentials: true,
  }))

  app.use('*', async (c, next) => {
    c.set('db', db)
    await next()
  })

  app.get('/health', (c) => c.text('OK'))

  return app
}

if (import.meta.main) {
  const required = ['JWT_SECRET', 'GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET', 'FRONTEND_URL']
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

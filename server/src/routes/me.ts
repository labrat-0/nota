import { Hono } from 'hono'
import type { AppVariables } from '../types'
import { jwtMiddleware, userMiddleware } from '../middleware/jwt'
import { listConnectedProviders, type CloudProvider } from '../db/schema'

export function meRoutes(): Hono<{ Variables: AppVariables }> {
  const app = new Hono<{ Variables: AppVariables }>()

  app.get('/', jwtMiddleware, userMiddleware, (c) => {
    const db = c.get('db')!
    const user = c.get('dbUser')!
    const linked = listConnectedProviders(db, user.id)
    const connected: Record<CloudProvider, boolean> = {
      dropbox: linked.includes('dropbox'),
      google: linked.includes('google'),
      onedrive: linked.includes('onedrive'),
      bitbucket: linked.includes('bitbucket'),
    }
    return c.json({
      id: user.id,
      github_id: user.github_id,
      login: user.login,
      avatar_url: user.avatar_url,
      has_repo_scope: (user.github_token_scope ?? '').includes('repo'),
      plan: user.plan ?? 'free',
      connected,
    })
  })

  return app
}

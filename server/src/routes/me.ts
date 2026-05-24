import { Hono } from 'hono'
import type { AppVariables } from '../types'
import { jwtMiddleware, userMiddleware } from '../middleware/jwt'

export function meRoutes(): Hono<{ Variables: AppVariables }> {
  const app = new Hono<{ Variables: AppVariables }>()

  app.get('/', jwtMiddleware, userMiddleware, (c) => {
    const user = c.get('dbUser')!
    return c.json({
      id: user.id,
      github_id: user.github_id,
      login: user.login,
      avatar_url: user.avatar_url,
      has_repo_scope: (user.github_token_scope ?? '').includes('repo'),
      plan: user.plan ?? 'free',
    })
  })

  return app
}

import type { Database } from 'bun:sqlite'

export interface User {
  id: number
  github_id: number
  login: string
  avatar_url: string | null
  github_access_token: string | null
  github_token_scope: string | null
  created_at: string
  plan: string | null
  ai_credits: number | null
  ai_credits_reset_at: string | null
}

export type AppVariables = {
  db: Database
  user?: { sub: string; login: string }
}

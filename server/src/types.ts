import type { Database } from 'bun:sqlite'

export interface User {
  id: number
  github_id: number
  login: string
  avatar_url: string | null
  created_at: string
}

export type AppVariables = {
  db: Database
  user?: { sub: string; login: string }
}

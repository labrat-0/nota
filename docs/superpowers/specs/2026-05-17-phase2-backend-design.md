# Phase 2 Backend Design — Nota

**Date:** 2026-05-17  
**Status:** Approved  
**Scope:** Bun + Hono + SQLite API server with GitHub OAuth, deployed to fly.io

---

## Overview

Add a standalone API backend to Nota. Frontend stays on GitHub Pages (adapter-static unchanged). Backend lives in `server/` within the same repo, runs as a separate process, deployed to fly.io. Phase 2 scope: GitHub OAuth only (auth + user identity). No GitHub token storage — that's Phase 3.

---

## Architecture

### Directory Structure

```
nota/
├── server/
│   ├── src/
│   │   ├── index.ts             # Hono app entry, mounts routes, starts server
│   │   ├── routes/
│   │   │   ├── auth.ts          # GET /auth/github, GET /auth/callback
│   │   │   └── me.ts            # GET /me (JWT-protected)
│   │   ├── db/
│   │   │   ├── client.ts        # bun:sqlite connection singleton
│   │   │   └── schema.ts        # users DDL + migrate()
│   │   ├── middleware/
│   │   │   └── jwt.ts           # Bearer token verification, attaches ctx.user
│   │   └── lib/
│   │       └── jwt.ts           # sign() / verify() wrappers using @hono/jwt
│   ├── tests/
│   │   ├── jwt.test.ts
│   │   ├── db.test.ts
│   │   └── routes.test.ts
│   ├── Dockerfile
│   ├── fly.toml
│   └── package.json
├── src/                          # existing SvelteKit frontend (unchanged)
│   └── lib/
│       ├── state/
│       │   └── auth.svelte.ts    # NEW: $state for user | null, JWT read/clear
│       └── utils/
│           └── api.ts            # NEW: fetch wrapper, injects Authorization header
└── ...
```

### Auth Flow

1. User clicks "Sign in with GitHub" → browser navigates to `GET /auth/github`
2. Server redirects to GitHub OAuth with `client_id` + `state` cookie (CSRF)
3. GitHub redirects to `GET /auth/callback?code=…&state=…`
4. Server verifies state, exchanges code for GitHub access token (not stored)
5. Server fetches `GET https://api.github.com/user` with the token
6. Server upserts user in SQLite (`github_id` is unique key)
7. Server signs JWT, redirects to `https://nota.ratlabs.tech?token=<jwt>`
8. Frontend reads `?token=` from URL, stores in localStorage, removes from URL
9. Subsequent requests: `Authorization: Bearer <jwt>` → `/me` validates

---

## Data Model

### SQLite — `users` table

```sql
CREATE TABLE IF NOT EXISTS users (
  id         INTEGER PRIMARY KEY,
  github_id  INTEGER UNIQUE NOT NULL,
  login      TEXT NOT NULL,
  avatar_url TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
```

Migration runs at startup via `migrate()` in `schema.ts`.

---

## API Surface

| Method | Path | Auth | Response |
|--------|------|------|----------|
| GET | `/auth/github` | — | 302 → GitHub OAuth |
| GET | `/auth/callback` | — | 302 → frontend with `?token=` or `?error=` |
| GET | `/me` | Bearer JWT | `{id, login, avatar_url}` |
| GET | `/health` | — | `200 OK` |

### JWT

- Algorithm: HS256
- Expiry: 7 days
- Secret: `JWT_SECRET` env var (required, no default)
- Payload: `{ sub: github_id (string), login: string, iat, exp }`

### CORS

Allowed origins:
- `https://nota.ratlabs.tech`
- `http://localhost:5173`

---

## Error Handling

| Scenario | Behavior |
|----------|----------|
| Bad OAuth code / GitHub API failure | Redirect to frontend `?error=auth_failed` |
| CSRF state mismatch | Redirect to frontend `?error=auth_failed` |
| JWT missing / invalid / expired | 401 `{"error":"unauthorized"}` |
| DB error | 500 `{"error":"internal"}`, log to stdout |
| Missing env vars at startup | Process exits with descriptive message |

All errors logged to stdout. fly.io ships logs to their dashboard.

---

## Frontend Changes

### `src/lib/state/auth.svelte.ts` (new)

```typescript
// $state for user | null
// On init: read JWT from localStorage, call /me to verify, populate user
// logout(): clear localStorage, set user = null
```

### `src/lib/utils/api.ts` (new)

```typescript
// fetch wrapper: reads JWT from localStorage, injects Authorization: Bearer
// On 401: calls auth.logout()
```

### `src/routes/+page.svelte` (minor update)

- Read `?token=` on load, store in localStorage, clean URL
- Show user avatar/login or "Sign in with GitHub" button in toolbar

---

## Testing

**Server tests** (Bun test runner in `server/tests/`):

- `jwt.test.ts`: sign → verify roundtrip, expired token rejection, bad secret rejection
- `db.test.ts`: upsert creates user, upsert updates existing user (in-memory SQLite)
- `routes.test.ts`: integration tests via `app.request(...)` with real in-memory SQLite
  - `/health` → 200
  - `/auth/github` → 302 with correct GitHub URL
  - `/me` with valid JWT → 200 with user data
  - `/me` with invalid JWT → 401
  - `/me` with no token → 401

No mocking of the database. GitHub OAuth callback not tested end-to-end (requires real credentials).

---

## Deployment

### fly.io

- `server/Dockerfile`: `FROM oven/bun:1`, copies server dir, `RUN bun install`, `CMD ["bun", "run", "src/index.ts"]`
- `server/fly.toml`: app name `nota-api`, internal port 3000
- Secrets via `fly secrets set`: `JWT_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`
- SQLite: persisted on fly.io volume mounted at `/data/nota.db`
- Health check: `GET /health`

### GitHub Actions (existing `deploy.yml`)

No changes needed — backend deploy is separate (`fly deploy` from `server/` dir, manual or separate workflow).

---

## Environment Variables

| Var | Required | Description |
|-----|----------|-------------|
| `JWT_SECRET` | Yes | HS256 signing secret, min 32 chars |
| `GITHUB_CLIENT_ID` | Yes | GitHub OAuth app client ID |
| `GITHUB_CLIENT_SECRET` | Yes | GitHub OAuth app client secret |
| `FRONTEND_URL` | Yes | `https://nota.ratlabs.tech` (callback redirect target) |
| `PORT` | No | Default 3000 |
| `DB_PATH` | No | Default `/data/nota.db` |

---

## Out of Scope (Phase 2)

- GitHub access token storage (Phase 3)
- GitHub repo sync (Phase 3)
- Pandoc exports (Phase 4)
- Stripe billing (Phase 4)
- AI assistant (Phase 5)

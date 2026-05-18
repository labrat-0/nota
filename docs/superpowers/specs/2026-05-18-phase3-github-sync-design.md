# Phase 3: GitHub Repo Sync — Design Spec

**Date:** 2026-05-18  
**Status:** Approved  
**Scope:** Two-way sync between Nota local notes and a `nota-notes` GitHub repo. Free for signed-in users. Billing added in Phase 4.

---

## Context

Nota stores notes in localStorage only. After GitHub OAuth (Phase 2), users expect their notes to survive across devices and browsers. Phase 3 adds bidirectional sync to a dedicated GitHub repo, using the user's existing GitHub account — no extra service required.

---

## Architecture

### Backend changes

**1. Schema migration — `users` table:**
```sql
ALTER TABLE users ADD COLUMN github_access_token TEXT;
ALTER TABLE users ADD COLUMN github_token_scope TEXT;
```
Both columns populated at OAuth callback alongside existing user upsert.

**2. OAuth scope update:**  
`/auth/github` requests `read:user repo` (was `read:user`). Token and scope stored in DB on callback.

**3. `/me` response gains:**
```json
{ "has_repo_scope": true }
```
Derived from `github_token_scope LIKE '%repo%'`.

**4. New route: `POST /sync`**  
JWT-protected. Accepts `[{ name, content, updatedAt }]`. Returns merged `[{ name, content, updatedAt }]`.

### Frontend changes

- `FileEntry` gains `updatedAt: number` (ms timestamp), set on every `updateContent()` call
- Sync button added to Toolbar (signed-in users only)
- `auth.svelte.ts` exposes `has_repo_scope` from `/me` response
- `sync.ts` utility handles the POST and merges result into files state

---

## Data Flow

```
Frontend                        Backend                        GitHub API
   │                               │                               │
   │  POST /sync [{name,content,   │                               │
   │  updatedAt}]  Bearer token    │                               │
   ├──────────────────────────────>│                               │
   │                               │  decode JWT, fetch user+token │
   │                               │  GET /repos/{login}/nota-notes│
   │                               ├──────────────────────────────>│
   │                               │  404? → POST /user/repos      │
   │                               ├──────────────────────────────>│
   │                               │  GET /contents/ (file list)   │
   │                               ├──────────────────────────────>│
   │                               │  GET each .md file + SHA      │
   │                               ├──────────────────────────────>│
   │                               │  merge (last-write-wins)      │
   │                               │  PUT changed files            │
   │                               ├──────────────────────────────>│
   │  [{name,content,updatedAt}]   │                               │
   │<──────────────────────────────│                               │
   │  replace local files,         │                               │
   │  persist to localStorage      │                               │
```

---

## Merge Logic

For each `.md` filename, classify as:

| Case | Action |
|------|--------|
| Local only | Push to GitHub via `PUT /contents/` |
| Remote only | Include in response; frontend adds to local |
| Both, local newer (`updatedAt > remoteCommitTime`) | Push local to GitHub; return local |
| Both, remote newer | Return remote content; do not push |

"Remote commit time" = timestamp of the last commit touching that file, from GitHub's `GET /repos/{login}/nota-notes/commits?path={file}&per_page=1`. This is one API call per file (N+1 pattern) — acceptable for MVP note counts, but worth batching in a future iteration.

File names are used as the unique key. Renames create a new file + delete the old one.

---

## Re-auth Flow

Existing users who signed in before `repo` scope was added have `github_token_scope = 'read:user'`. When they click Sync:

1. Frontend checks `auth.user.has_repo_scope`
2. If false → show inline prompt in Toolbar: `"GitHub repo access needed"` + `[Reconnect]` link to `/auth/github` (which now requests `repo` scope)
3. After reconnect, token is updated in DB with new scope

---

## Toolbar UI

Sync button (cloud icon), visible only when signed in:

| State | Appearance |
|-------|-----------|
| Idle | Cloud icon, clickable |
| Syncing | Spinner, not clickable |
| Success | Brief "Synced ✓" text (2s), returns to idle |
| Error | Red dot + hover tooltip with message |
| No repo scope | "GitHub repo access needed — [Reconnect]" |

Sync is manual-only. No auto-sync timer.

---

## API Contract

### `POST /sync`

**Request:**
```json
[
  { "name": "readme.md", "content": "# Hello", "updatedAt": 1716045600000 }
]
```

**Response 200:**
```json
[
  { "name": "readme.md", "content": "# Hello", "updatedAt": 1716045600000 }
]
```

**Error responses:**
- `401` — invalid/expired JWT
- `403` — authenticated but missing `repo` scope
- `502` — GitHub API error (with message)
- `429` — GitHub rate limit hit

---

## File Changes

### Server
| File | Change |
|------|--------|
| `src/db/schema.ts` | Add migration for `github_access_token`, `github_token_scope` columns |
| `src/routes/auth.ts` | Update scope to `read:user repo`, store token+scope in upsert |
| `src/routes/me.ts` | Add `has_repo_scope` to response |
| `src/routes/sync.ts` | New file — `POST /sync` handler |
| `src/lib/github.ts` | New file — GitHub API client (repo create, list files, get file, put file, get commit time) |
| `src/index.ts` | Register `/sync` route |
| `tests/sync.test.ts` | New file — sync route tests with mocked GitHub API |

### Frontend
| File | Change |
|------|--------|
| `src/lib/state/files.svelte.ts` | Add `updatedAt: number` to `FileEntry`, set in `updateContent()` |
| `src/lib/state/auth.svelte.ts` | Add `has_repo_scope` from `/me` response |
| `src/lib/utils/sync.ts` | New file — `syncNotes()` calls POST /sync, returns merged list |
| `src/lib/components/Toolbar.svelte` | Add sync button with state machine (idle/syncing/success/error/needs-scope) |
| `tests/sync.test.ts` | New file — sync utility + toolbar state tests |

---

## Testing

### Server tests (`tests/sync.test.ts`)
- Unauthenticated request → 401
- Valid JWT, scope = `read:user` → 403
- Local-only file → pushed to GitHub (mocked), returned in response
- Remote-only file → returned in response, not pushed
- Both present, local newer → local pushed, returned
- Both present, remote newer → remote returned, local not pushed
- `nota-notes` repo 404 → creation called, then sync proceeds

### Frontend tests
- `updateContent()` sets `updatedAt` to current timestamp
- Sync button hidden when `auth.user === null`
- Sync button shows re-auth prompt when `has_repo_scope === false`
- Successful sync replaces file list and persists to localStorage

GitHub API mocked in all tests — no real network calls in CI.

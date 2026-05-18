# Nota — Design Spec
**Date:** 2026-05-17  
**Status:** Approved  
**Repo:** https://github.com/labrat-0/nota.git (private)  
**Icons:** `~/Downloads/nota-logo_icons.zip` — full PWA/platform set, favicon included

---

## Overview

Nota is a public SaaS markdown editor that combines:
- A full-featured Markdown editor with live preview (like dillinger.io)
- DOCX → Markdown conversion (like word2md.com)
- Multi-format export via Pandoc (PDF, HTML, DOCX, EPUB, RST)
- GitHub repo sync

Freemium model with one-time payment option for Pro.

---

## Architecture

```
Frontend (SvelteKit PWA)
  ↕ REST API
Backend (Bun + Hono, Hetzner VPS)
  ↕
GitHub API · Stripe · Pandoc (subprocess)
```

**Frontend** deployed to Vercel or Cloudflare Pages. PWA manifest for installability.  
**Backend** runs on existing Hetzner VPS. SQLite for user/entitlement storage.

### Why this split
DOCX→MD uses mammoth.js (in-browser, zero server cost). Pandoc exports require a real process — no WASM shortcut that supports the full format matrix. GitHub OAuth + Stripe webhooks need a server callback URL. SQLite on the VPS keeps infra minimal with no managed DB dependency.

---

## Frontend

**Stack:** SvelteKit + TypeScript + Vite  
**PWA:** Service worker for offline editor access (editor works offline; exports/sync require connection)

### Editor
- **Engine:** CodeMirror 6 — syntax highlighting, keybindings, extensible
- **Preview renderer:** marked.js (fast, spec-compliant, extensible via plugins)
- **DOCX import:** mammoth.js — runs entirely in-browser, no upload needed, instant

### Layout: Three-Pane, All Collapsible

```
[ Files sidebar ] | [ Editor ] | [ Preview ]
```

Each pane has an independent collapse toggle (thin strip + expand arrow when collapsed).  
Keyboard shortcuts: `⌘\` toggle sidebar, `⌘P` toggle preview.  
Responsive: on mobile, sidebar hidden by default, split pane collapses to editor-only.

### Visual Style
- Light default with dark mode toggle (🌙)
- Accent: violet (`#7c3aed`)
- Editor pane: clean white, monospace font
- Preview pane: serif font, slight off-white background
- Pro features: `PRO` badge on locked actions; `Upgrade →` CTA in top nav

---

## Backend

**Stack:** Bun + Hono  
**Database:** SQLite (via `bun:sqlite`) — schema: `users(id, github_id, email, stripe_customer_id, plan, created_at)`

### Endpoints

| Route | Purpose |
|---|---|
| `GET /api/auth/github` | Start GitHub OAuth flow |
| `GET /api/auth/github/callback` | Exchange code → token, upsert user, set session cookie |
| `POST /api/convert` | Pandoc conversion — body: `{content, from, to}` — **Pro only** |
| `GET /api/sync/repos` | List user's GitHub repos |
| `GET /api/sync/file` | Read file from repo |
| `PUT /api/sync/file` | Write/commit file to repo |
| `POST /api/stripe/checkout` | Create Stripe checkout session |
| `POST /api/stripe/webhook` | Handle payment events, update entitlement |

### Pandoc conversion
- Spawned as subprocess: `pandoc --from=markdown --to=<format> -o <output>`
- Supported output formats: `pdf`, `html`, `docx`, `epub`, `rst`
- Input: Markdown string from request body
- Output: file buffer streamed back as download
- 30s timeout; error returns 422 with Pandoc stderr

### Session auth
- HTTP-only signed cookie (no JWT)
- Middleware checks cookie + queries SQLite for user + plan on protected routes

---

## Freemium Split

| Feature | Free | Pro |
|---|---|---|
| Markdown editor | ✓ | ✓ |
| Live preview | ✓ | ✓ |
| DOCX → Markdown | ✓ | ✓ |
| Local file storage (FSA API) | ✓ | ✓ |
| Export `.md` | ✓ | ✓ |
| Export PDF / HTML / DOCX / EPUB / RST | — | ✓ |
| GitHub repo sync | — | ✓ |

**Pricing:** One-time payment (Stripe payment link, not subscription). Amount TBD.

---

## Auth & GitHub Sync

GitHub OAuth is the only auth method — doubles as the identity layer and sync credential.

**Auth flow:**
1. User clicks "Sign in with GitHub"
2. Redirect to `GET /api/auth/github` → GitHub OAuth authorize URL
3. GitHub redirects to callback with `code`
4. Backend exchanges `code` for `access_token`, fetches GitHub user profile
5. Upsert user in SQLite, set session cookie
6. Redirect to app

**Sync flow:**
- Access token stored server-side in SQLite against user row (backend is sole reader)
- `GET /api/sync/repos` → GitHub API `/user/repos` (filtered to user-owned)
- `PUT /api/sync/file` → GitHub API `PUT /repos/:owner/:repo/contents/:path` (create or update, auto-generates commit message)

---

## Key User Flows

### DOCX Import (free)
1. User clicks "Import DOCX" in top nav
2. File picker opens (native browser)
3. mammoth.js converts DOCX → Markdown in-browser
4. Content loads into editor, filename set as document title
5. No network request made

### Pro Export (paid)
1. User clicks "Export ▾" → picks format
2. If not Pro: upgrade modal shown
3. If Pro: POST to `/api/convert` with markdown content + target format
4. Backend runs Pandoc, streams file back
5. Browser triggers download

### GitHub Sync (paid)
1. User connects GitHub (OAuth)
2. File sidebar shows "GitHub" section with repo picker
3. Opening a repo file loads content into editor
4. Save commits directly to repo with auto-generated message
5. Manual "Push" button for explicit commit control

---

## Error Handling

- Pandoc failure: surface Pandoc stderr in a dismissible toast, never a blank download
- GitHub API rate limit: 429 response shown in sync panel with retry countdown
- Unauthenticated Pro action: upgrade modal, not an error page
- Offline: editor remains fully functional; sync/export buttons disabled with "Offline" tooltip
- FSA API not supported (older browsers): fall back to `<input type="file">` + `download` attribute, show banner

---

## Tech Stack Summary

| Layer | Choice |
|---|---|
| Frontend framework | SvelteKit |
| Editor engine | CodeMirror 6 |
| Markdown renderer | marked.js |
| DOCX import | mammoth.js |
| Backend runtime | Bun |
| Backend framework | Hono |
| Database | SQLite (bun:sqlite) |
| Exports | Pandoc (subprocess) |
| Auth | GitHub OAuth |
| Payments | Stripe (one-time) |
| Frontend deploy | Cloudflare Pages |
| Backend deploy | Hetzner VPS (existing) |

---

## Out of Scope (v1)

- Real-time collaboration
- Comments / annotations
- Custom domains
- Team plans
- Mobile native app

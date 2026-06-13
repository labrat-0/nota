# Nota — Project State

**Repo:** https://github.com/labrat-0/nota.git (private)  
**Live:** https://nota.ratlabs.tech (GitHub Pages via gh-pages branch)  
**Stack:** SvelteKit 2 + Svelte 5 runes, CodeMirror 6, marked 18, mammoth.js, vite-plugin-pwa, @sveltejs/adapter-static

## Commands

```bash
npm run dev      # dev server
npm test         # vitest (18 tests)
npm run build    # adapter-static → build/
```

## Key Files

```
src/lib/state/
  theme.svelte.ts      # dark/light toggle, localStorage
  layout.svelte.ts     # sidebarOpen, previewOpen
  files.svelte.ts      # file list, folders (color/icon/order), dirty tracking, foldersUpdatedAt
  folderUi.svelte.ts   # per-device folder expand state (collapsed by default), localStorage
  auth.svelte.ts       # GitHub OAuth user state, plan field
  aiconfig.svelte.ts   # BYOK provider/apiKey/model/baseUrl, localStorage
  focus.svelte.ts      # focus mode active + word goal

src/lib/components/
  Toolbar.svelte       # logo, filename, Sync, Export dropdown, account menu
  Sidebar.svelte       # file list, folders (icon/color picker, drag-reorder, context menu), rename
  Editor.svelte        # CodeMirror 6
  Preview.svelte       # marked.js render, word/char count
  Pane.svelte          # collapsible pane wrapper
  SettingsModal.svelte # dark mode, BYOK AI provider config, focus goal
  TemplateModal.svelte # template picker + AI template-fill flow
  TableEditor.svelte   # visual GFM table editor
  FocusBar.svelte      # focus mode word-count bar

src/lib/utils/
  fsa.ts               # File System Access API + blob fallback
  docx.ts              # mammoth.js DOCX→Markdown
  nanoid.ts            # ID generator
  ai.ts                # BYOK provider abstraction, generateFromTemplate()
  sync.ts              # GitHub sync API client; folder metadata via .nota/workspace.json manifest
  export.ts            # multi-format export API client
  table.ts             # GFM table rendering

src/lib/templates/
  index.ts             # 40+ markdown templates

server/src/routes/
  auth.ts              # GitHub OAuth: authorize + callback → JWT
  me.ts                # GET /me — user + plan (dormant)
  sync.ts              # POST/DELETE sync — GitHub file sync (ungated)
  export.ts            # POST /export — Pandoc subprocess (ungated)

src/routes/
  +layout.svelte       # dark class on <html>
  +layout.ts           # prerender = true
  +page.svelte         # three-pane layout, keyboard shortcuts

.github/workflows/deploy.yml   # push main → build → gh-pages
static/CNAME                   # nota.ratlabs.tech
```

## Svelte 5 Patterns Used

- Module-level `$state` in `.svelte.ts` files for shared reactive state
- `vi.resetModules()` + dynamic import in tests for state isolation
- `ignoreNextUpdate` flag in Editor to prevent CodeMirror ↔ Svelte feedback loop

## Current Status

**All features shipped and open.** Editor, live preview, DOCX→MD, local file
storage (FSA), Export .md, dark mode, PWA, rename — plus markdown templates,
visual table editor, focus mode, GitHub repo sync, 5-format Pandoc export, and
BYOK AI template-fill. No paywall — every signed-in user has full access.

## Features (all available to signed-in users)

| Feature | Notes |
|---|---|
| Markdown editor + live preview | — |
| DOCX → Markdown | mammoth.js |
| Local file storage (FSA) | File System Access API + blob fallback |
| Export .md | — |
| Markdown templates (40+) | `src/lib/templates/index.ts` |
| Visual table editor | `TableEditor.svelte` |
| Focus mode | word-goal tracking |
| Export PDF / HTML / DOCX / EPUB / RST | Pandoc backend |
| GitHub repo sync | needs GitHub OAuth + repo scope; folder color/icon/order sync via `.nota/workspace.json` manifest (last-write-wins on `foldersUpdatedAt`) |
| AI template-fill (BYOK) | user supplies own API key, stored browser-side |

**Paywall deferred.** Pro gating was removed in `f460e1a` until a payment
provider ships. The `users.plan` column + `/me` exposure stay dormant as
plumbing for a future gate — no endpoint currently checks it.

## Roadmap

- **Phase 1.5** ✅ Markdown templates, visual table editor, focus mode
- **Phase 2** ✅ Backend (Bun + Hono, SQLite) + GitHub OAuth
- **Phase 3** ✅ GitHub repo sync
- **Phase 4** ✅ Pandoc exports — Stripe payment still **deferred** (in progress, separate)
- **Phase 5** ✅ AI template-fill — delivered as **BYOK** (multi-provider), not server-side credits

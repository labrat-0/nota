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
  files.svelte.ts      # file list, active file, rename, dirty tracking

src/lib/components/
  Toolbar.svelte       # logo, filename, Export .md, Import DOCX, dark toggle
  Sidebar.svelte       # file list, dblclick-to-rename, new/open
  Editor.svelte        # CodeMirror 6
  Preview.svelte       # marked.js render, word/char count
  Pane.svelte          # collapsible pane wrapper

src/lib/utils/
  fsa.ts               # File System Access API + blob fallback
  docx.ts              # mammoth.js DOCX→Markdown
  nanoid.ts            # ID generator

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

**Phase 1 complete.** Free tier functional: editor, live preview, DOCX→MD, local file storage (FSA), Export .md, dark mode, PWA manifest, rename files.

## Freemium Split

| Feature | Free | Pro |
|---|---|---|
| Markdown editor + preview | ✓ | ✓ |
| DOCX → Markdown | ✓ | ✓ |
| Local file storage (FSA) | ✓ | ✓ |
| Export .md | ✓ | ✓ |
| Markdown templates | ✓ | ✓ |
| Visual table editor | ✓ | ✓ |
| Focus mode | ✓ | ✓ |
| Export PDF / HTML / DOCX / EPUB / RST (Pandoc) | — | ✓ |
| GitHub repo sync | — | ✓ |
| AI writing assistant (Claude API) | limited | ✓ unlimited |

## Roadmap

- **Phase 1.5** (frontend-only): Markdown templates, visual table editor, focus mode
- **Phase 2**: Backend (Bun + Hono, SQLite) + GitHub OAuth
- **Phase 3**: GitHub repo sync (Pro)
- **Phase 4**: Pandoc exports (Pro) + Stripe one-time payment
- **Phase 5**: AI writing assistant (Claude API) — build last

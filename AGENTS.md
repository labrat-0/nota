# Nota — Project State

**What:** A local-first markdown editor that runs entirely in the browser.
No backend, no account, no telemetry — a single static SvelteKit app.
**Stack:** SvelteKit 2 + Svelte 5 runes, CodeMirror 6, marked 18, mammoth.js, vite-plugin-pwa, @sveltejs/adapter-static

## Commands

```bash
npm run dev      # dev server (http://localhost:5173)
npm test         # vitest
npm run check    # svelte-check (types + a11y)
npm run build    # adapter-static → build/ (plain static files)
npm run preview  # serve the production build
```

## Key Files

```
src/lib/state/
  theme.svelte.ts      # dark/light toggle, localStorage
  layout.svelte.ts     # sidebarOpen, previewOpen
  files.svelte.ts      # file list, folders (color/icon/order), dirty tracking
  folderUi.svelte.ts   # per-device folder expand state (collapsed by default), localStorage
  aiconfig.svelte.ts   # BYOK provider/apiKey/model/baseUrl, localStorage
  focus.svelte.ts      # focus mode active + word goal
  editor-bus.svelte.ts # editor insert bus
  editorPrefs.svelte.ts# editor preferences

src/lib/components/
  Toolbar.svelte       # logo, filename, Import, Insert, Export (.md / PDF), Settings
  Sidebar.svelte       # file list, folders (icon/color picker, drag-reorder, context menu), rename
  Editor.svelte        # CodeMirror 6
  Preview.svelte       # marked.js render, word/char count
  Pane.svelte          # collapsible pane wrapper
  SettingsModal.svelte # dark mode, BYOK AI provider config, focus goal
  AIModal.svelte       # template picker + AI template-fill / from-scratch flow (BYOK)
  TableEditor.svelte   # visual GFM table editor
  FocusBar.svelte      # focus mode word-count bar

src/lib/utils/
  fsa.ts               # File System Access API + blob fallback
  docx.ts              # mammoth.js DOCX→Markdown (client-side)
  pdf.ts               # client-side PDF export via browser print
  delete.ts            # local note deletion
  nanoid.ts            # ID generator
  ai.ts                # BYOK provider abstraction (direct browser→provider), generateFromTemplate()
  table.ts             # GFM table rendering
  storage.ts / idb.ts  # localStorage + IndexedDB helpers

src/lib/templates/
  index.ts             # 40+ markdown templates

src/routes/
  +layout.svelte       # dark class on <html>
  +layout.ts           # prerender = true
  +page.svelte         # three-pane layout, keyboard shortcuts, drag-drop import
```

## Svelte 5 Patterns Used

- Module-level `$state` in `.svelte.ts` files for shared reactive state
- `vi.resetModules()` + dynamic import in tests for state isolation
- `ignoreNextUpdate` flag in Editor to prevent CodeMirror ↔ Svelte feedback loop

## Current Status

**Local-only.** Everything runs client-side with no server. The former hosted
backend (Bun/Hono on Fly.io: GitHub OAuth, repo sync, Pandoc export) was removed
when the hosted service was retired, along with all payment plumbing. Clone and
`npm run dev` — no env vars, no setup.

## Features (all client-side)

| Feature | Notes |
|---|---|
| Markdown editor + live preview | CodeMirror 6 + marked |
| DOCX → Markdown | mammoth.js, client-side |
| Local file storage | File System Access API + blob fallback, IndexedDB/localStorage |
| Export | `.md` and PDF (browser print) |
| Markdown templates (40+) | `src/lib/templates/index.ts` |
| Visual table editor | `TableEditor.svelte` |
| Focus mode | word-goal tracking |
| AI template-fill (BYOK) | user supplies own API key, stored browser-side, direct browser→provider |
| Dark mode + installable PWA | — |

## Notes for contributors

- No backend to run or deploy. `npm run build` emits a static site to `build/`.
- AI is opt-in and BYOK: keys live in `localStorage` and are sent straight to the
  user's chosen provider (Anthropic / OpenAI / OpenRouter / custom). Never proxied.
- Pre-existing `svelte-check` notes: mammoth's `convertToHtml` type def and a few
  a11y warnings — runtime is fine.

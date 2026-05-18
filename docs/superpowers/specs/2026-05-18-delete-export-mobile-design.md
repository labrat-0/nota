# Delete, Export Formats, Mobile PWA — Design Spec

**Date:** 2026-05-18  
**Phase:** 1.75 (pre-payment feature batch)  
**Status:** Draft

## 1. Delete Note

### Overview
Users can now delete individual notes. Deletion cascades: if signed in with GitHub repo scope, the file is removed from the remote `nota-notes` repo via `DELETE /sync/:filename`. Unsigned users get local-only deletion.

### State Changes
- Add `deleteFile(id: string)` to `files.svelte.ts`
- Removes file from `_files.list` by ID
- If deleting the active file, switches to the next file (or first if deleted is last)
- If only 1 file remains, auto-create a new untitled before deletion completes (prevent empty state)
- Calls `persist()`

### Frontend UI (Sidebar)
- Add X button to each file item in Sidebar
- X visible on hover (desktop) / always visible (mobile / touch)
- On click: if signed in with repo scope, show minimal context (no confirm dialog — undo isn't available anyway)
  - Call `DELETE /sync/:filename`
  - On success: call `files.deleteFile(id)` locally
  - On error: show error toast, leave file intact
- If not signed in: just call `files.deleteFile(id)` (local only)

### Server Endpoint
- `DELETE /sync/:filename`
- Requires auth (JWT + `jwtMiddleware`)
- Check `has_repo_scope` (user.github_token_scope includes `repo`)
- Call `deleteFile(token, login, filename)` from `github.ts`
- GitHub API: `DELETE /repos/{login}/nota-notes/contents/{filename}`
- Return 204 on success, error JSON on failure

### GitHub Helper
- Add `deleteFile(token: string, login: string, filename: string)` to `lib/github.ts`
- Uses GitHub REST API with bearer token

## 2. Export Formats (Pandoc)

### Overview
Expand Export button to multi-format dropdown. Formats: HTML (standalone), DOCX, EPUB, RST. `.md` export remains client-side. PDF deferred (requires LaTeX/wkhtmltopdf; browser print-to-PDF covers use case).

### Server Setup
- Update `Dockerfile`: install pandoc (`apt-get install pandoc`)
- Add `POST /export` endpoint in `server/src/routes/export.ts`

### Export Endpoint
- `POST /export`
- Body: `{ content: string, format: 'html' | 'docx' | 'epub' | 'rst' }`
- No auth required (client-side content, no persistence)
- Runs: `pandoc --from=markdown --to={format} [--standalone for html]`
- Returns binary (DOCX, EPUB) or text (HTML, RST) with correct `Content-Type`
- Error: return 400 with error message if pandoc fails

### Frontend UI (Toolbar)
- Replace "Export .md" button with "Export ▾" dropdown
- Options: `.md` (client-side, instant), HTML, DOCX, EPUB, RST (all call `/export`)
- `.md` click: existing behavior (no server call)
- Other formats: call `/export`, receive file, trigger download via blob + `<a>`
- Disabled if no active file

### Implementation
- Update `Toolbar.svelte`: replace export button with dropdown select or button group
- Add `exportToFormat(format: 'html' | 'docx' | 'epub' | 'rst')` in `toolbar` or `utils/export.ts`
- Handle errors gracefully (show toast)

## 3. Mobile PWA Layout

### Viewport & Manifest
- Check manifest.json (✓ exists with icons)
- Verify: `viewport` meta tag present with `viewport-fit=cover` for notches
- Verify: `theme-color` matches current theme (currently `#7c3aed`, will update to match dark/light toggle)
- Add iOS meta: `<meta name="apple-mobile-web-app-capable" content="yes">`, status bar style

### Responsive Layout
- Desktop (≥ 640px): current 3-pane layout (sidebar + editor + preview)
- Mobile (< 640px): bottom tab bar + single active pane

### Mobile Tab Bar
- Component: `BottomTabBar.svelte` (new)
- Tabs: Files | Edit | Preview
- Active state: driven by `layout.activePane` state
- Sync button: moves to overflow menu (see below)
- Touch target: ≥44px per tab
- Fixed position, z-index above editor

### Mobile Toolbar Simplification
- Logo + filename (always shown)
- Overflow menu (⋯) with: Templates, Import DOCX, Export, Sync, Sign in/out
- Remove dark mode toggle (use menu, or iOS auto-respects system)
- Mobile toolbar height: same as desktop (44px)

### State Management
- Add `layout.activePane` state: `'files' | 'edit' | 'preview'`
- Default: `'edit'`
- Tab clicks update `activePane`
- Toggle buttons (sidebar/preview) removed on mobile, or hidden

### Pane Visibility
- Desktop: all three panes visible (current behavior)
- Mobile: Pane component with `open` and `side` → hide non-active panes
  - Files pane: open if `activePane === 'files'`
  - Preview pane: open if `activePane === 'preview'`
  - Editor: always open, full width when Files/Preview closed
- Smooth transitions (fade/slide)

### Responsiveness Breakpoint
- 640px (or 768px if needed for toolbar overflow)
- Media query: `@media (max-width: 640px)` → show tab bar, hide pane toggles

## Test Plan

### Delete
- [ ] Unsigned user: delete file locally, verify removed from list
- [ ] Signed in + repo scope: delete file, verify `/sync/:filename` called, verify removed from GitHub repo
- [ ] Signed in + missing scope: delete button shows error or redirects to re-auth
- [ ] Last file deleted: auto-create untitled (no empty state)

### Export
- [ ] `.md` export: client-side, instant, downloads with correct name
- [ ] HTML export: downloads standalone HTML (opening in browser works)
- [ ] DOCX export: downloads valid .docx (can open in Word/LibreOffice)
- [ ] EPUB export: downloads valid .epub (can open in reader)
- [ ] RST export: downloads .rst (can view as text)
- [ ] No active file: Export button disabled

### Mobile
- [ ] Viewport meta tags present
- [ ] Tab bar visible on <640px
- [ ] Tabs switch panes correctly
- [ ] Touch targets ≥44px
- [ ] No horizontal scroll on mobile
- [ ] PWA installable on iOS/Android

## Files to Create/Modify

**Frontend:**
- `src/lib/state/files.svelte.ts` — add `deleteFile(id)`
- `src/lib/state/layout.svelte.ts` — add `activePane` state
- `src/lib/components/Sidebar.svelte` — add X delete button
- `src/lib/components/BottomTabBar.svelte` — **new**
- `src/lib/components/Toolbar.svelte` — refactor export, add overflow menu
- `src/lib/utils/export.ts` — **new**, export formats helper
- `src/routes/+layout.svelte` — add viewport meta tags for iOS
- `src/routes/+page.svelte` — add tab bar on mobile, conditionally show panes

**Backend:**
- `server/src/routes/export.ts` — **new**, pandoc export endpoint
- `server/src/lib/github.ts` — add `deleteFile()`
- `Dockerfile` — install pandoc
- `server/src/routes/sync.ts` — add DELETE handler

## Open Questions (Resolved)
- ✓ Exports free or Pro? → Free for now (paywall Phase 4)
- ✓ PDF export? → Deferred (use browser print-to-PDF)
- ✓ Mobile layout? → Bottom tab bar
- ✓ Delete confirm dialog? → No (undo unavailable, low friction)

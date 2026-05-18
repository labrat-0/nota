# Delete, Export Formats, Mobile PWA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship three independent features: delete notes locally/remotely, export to multiple formats via Pandoc, and responsive mobile layout with bottom tab bar.

**Architecture:** Delete is frontend + backend (small scope). Export adds a server endpoint (Pandoc) and refactors Toolbar. Mobile adds state, new BottomTabBar component, and responsive media queries. All three are independent and can be reviewed separately.

**Tech Stack:** SvelteKit 2 + Svelte 5 runes, Hono (server), Bun test, vitest (frontend), GitHub API, Pandoc 2.x

---

## Phase 1: Delete Note

### Task 1: Add deleteFile() to files state

**Files:**
- Modify: `src/lib/state/files.svelte.ts:92-100`

- [ ] **Step 1: Add deleteFile method to exports**

```typescript
export const files = {
  // ... existing methods ...

  deleteFile(id: string) {
    const index = _files.list.findIndex(f => f.id === id);
    if (index === -1) return;

    // If deleting active file, switch to next or first
    if (_files.activeId === id) {
      const nextIndex = index < _files.list.length - 1 ? index + 1 : Math.max(0, index - 1);
      _files.activeId = _files.list[nextIndex]?.id ?? '';
    }

    _files.list.splice(index, 1);

    // If only 1 file left (or none), create new untitled
    if (_files.list.length === 0) {
      const newFile: FileEntry = { 
        id: nanoid(), 
        name: 'untitled.md', 
        content: '', 
        handle: null, 
        dirty: false, 
        updatedAt: Date.now() 
      };
      _files.list.push(newFile);
      _files.activeId = newFile.id;
    }

    persist();
  },
};
```

- [ ] **Step 2: Run tests to verify no breakage**

```bash
cd "/home/labrat/Github Projects/nota"
npm test
```

Expected: All 43 frontend tests pass. No new failures.

- [ ] **Step 3: Commit**

```bash
git add src/lib/state/files.svelte.ts
git commit -m "feat: add deleteFile() to files state"
```

---

### Task 2: Add delete button to Sidebar with error handling

**Files:**
- Modify: `src/lib/components/Sidebar.svelte`
- Create: `src/lib/utils/delete.ts`

- [ ] **Step 1: Create delete utility with error toast helper**

```typescript
// src/lib/utils/delete.ts
import { files } from '$lib/state/files.svelte';
import { auth } from '$lib/state/auth.svelte';

export class DeleteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DeleteError';
  }
}

export async function deleteNote(id: string, filename: string): Promise<void> {
  const token = auth.getToken();
  const hasRepoScope = auth.user?.has_repo_scope ?? false;

  // Remote delete if signed in with scope
  if (token && hasRepoScope) {
    const res = await fetch(`${auth.apiBase}/sync/${encodeURIComponent(filename)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({})) as { error?: string };
      throw new DeleteError(body.error ?? `Delete failed: ${res.status}`);
    }
  }

  // Local delete after remote succeeds (or if unsigned)
  files.deleteFile(id);
}
```

- [ ] **Step 2: Update Sidebar to add delete button with error toast**

Replace the file loop section in `Sidebar.svelte`:

```svelte
<script lang="ts">
  import { files } from '$lib/state/files.svelte';
  import { openFile } from '$lib/utils/fsa';
  import { deleteNote, DeleteError } from '$lib/utils/delete';

  let renamingId: string | null = $state(null);
  let renameValue = $state('');
  let deleteError: string | null = $state(null);
  let deletingId: string | null = $state(null);

  // ... existing functions (startRename, commitRename, etc.) ...

  async function handleDelete(id: string, name: string) {
    deletingId = id;
    deleteError = null;
    try {
      await deleteNote(id, name);
    } catch (err) {
      deleteError = err instanceof DeleteError ? err.message : 'Delete failed';
      deletingId = null;
    }
  }

  function clearDeleteError() {
    deleteError = null;
  }
</script>

{#each files.list as file (file.id)}
  {#if renamingId === file.id}
    <!-- existing rename input -->
  {:else}
    <div class="file-item-wrapper">
      <button
        class="file-item"
        class:active={file.id === files.activeId}
        disabled={deletingId === file.id}
        onclick={() => files.setActive(file.id)}
        ondblclick={() => startRename(file.id, file.name)}
        title="Double-click to rename"
      >
        <span class="file-icon">📄</span>
        <span class="file-name">{file.name}</span>
        {#if file.dirty}<span class="dirty-dot">•</span>{/if}
      </button>
      <button
        class="file-delete"
        onclick={() => handleDelete(file.id, file.name)}
        disabled={deletingId === file.id}
        title="Delete this note"
        aria-label="Delete {file.name}"
      >
        ✕
      </button>
    </div>
  {/if}
{/each}

{#if deleteError}
  <div class="delete-error" role="alert">
    {deleteError}
    <button onclick={clearDeleteError} aria-label="Dismiss error">×</button>
  </div>
{/if}

<style>
  .file-item-wrapper {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    margin-bottom: 0.1rem;
  }

  .file-item {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 0.3rem;
    text-align: left;
    padding: 0.3rem 0.5rem;
    border: none;
    border-radius: 4px;
    background: none;
    cursor: pointer;
    color: var(--text-muted);
    font-size: 0.75rem;
  }

  .file-item:hover { background: var(--bg-surface); }
  .file-item.active {
    background: var(--accent-bg);
    color: var(--accent);
    border-left: 2px solid var(--accent);
  }

  .file-delete {
    opacity: 0;
    padding: 0.2rem 0.4rem;
    border: none;
    background: transparent;
    color: var(--text-muted);
    cursor: pointer;
    font-size: 0.8rem;
    transition: opacity 0.12s;
  }

  .file-item-wrapper:hover .file-delete {
    opacity: 1;
  }

  .file-delete:hover {
    color: var(--danger, #e05252);
  }

  .delete-error {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.5rem;
    margin: 0.5rem 0.4rem;
    background: rgba(224, 82, 82, 0.1);
    border: 1px solid var(--danger, #e05252);
    border-radius: 4px;
    color: var(--danger, #e05252);
    font-size: 0.7rem;
  }

  .delete-error button {
    background: none;
    border: none;
    color: inherit;
    cursor: pointer;
    font-size: 1rem;
    padding: 0;
  }

  /* Mobile: delete button always visible */
  @media (max-width: 640px) {
    .file-delete {
      opacity: 1;
    }
  }
</style>
```

- [ ] **Step 3: Run tests**

```bash
npm test
```

Expected: All 43 tests pass. No new failures.

- [ ] **Step 4: Start dev server and test manually**

```bash
npm run dev
```

- Open http://localhost:5173
- Create a new file
- Hover over it (desktop) or see delete button (mobile)
- Click delete, verify file is removed
- If signed in, verify DELETE request in DevTools Network tab
- If not signed in, verify local-only deletion works

- [ ] **Step 5: Commit**

```bash
git add src/lib/components/Sidebar.svelte src/lib/utils/delete.ts
git commit -m "feat(sidebar): add delete button with error handling"
```

---

### Task 3: Add DELETE /sync/:filename endpoint

**Files:**
- Modify: `server/src/lib/github.ts`
- Modify: `server/src/routes/sync.ts`

- [ ] **Step 1: Add deleteFile helper to github.ts**

```typescript
// Add to server/src/lib/github.ts

export async function deleteFile(token: string, login: string, filename: string): Promise<void> {
  const url = `https://api.github.com/repos/${login}/nota-notes/contents/${filename}`;

  // First, get the current file to get its SHA
  const getRes = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github.v3+json' },
  });

  if (!getRes.ok) {
    if (getRes.status === 404) throw new Error('File not found on GitHub');
    throw new Error(`GitHub API error: ${getRes.status}`);
  }

  const { sha } = await getRes.json() as { sha: string };

  // Now delete it
  const deleteRes = await fetch(url, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github.v3+json' },
    body: JSON.stringify({ message: `Delete ${filename}`, sha }),
  });

  if (!deleteRes.ok) {
    throw new Error(`GitHub delete failed: ${deleteRes.status}`);
  }
}
```

- [ ] **Step 2: Add DELETE handler to sync.ts routes**

```typescript
// In server/src/routes/sync.ts, add DELETE handler to the router:

export function syncRoutes(): Hono<{ Variables: AppVariables }> {
  const app = new Hono<{ Variables: AppVariables }>()

  app.post('/', jwtMiddleware, async (c) => {
    // ... existing POST /sync handler ...
  })

  app.delete('/:filename', jwtMiddleware, async (c) => {
    const { sub } = c.get('user')!
    const db = c.get('db')!
    const filename = c.req.param('filename')

    const user = getUserByGithubId(db, Number(sub))
    if (!user) return c.json({ error: 'unauthorized' }, 401)

    const scope = user.github_token_scope ?? ''
    if (!scope.includes('repo')) {
      return c.json({ error: 'repo_scope_required' }, 403)
    }

    if (!filename || filename.includes('..') || filename.includes('/')) {
      return c.json({ error: 'invalid_filename' }, 400)
    }

    try {
      const token = user.github_access_token!
      const login = user.login
      await deleteFile(token, login, filename)
      return c.json({}, 204)
    } catch (err) {
      console.error('Delete error:', err)
      return c.json(
        { error: 'delete_failed', message: err instanceof Error ? err.message : 'unknown' },
        400
      )
    }
  })

  return app
}
```

- [ ] **Step 3: Import deleteFile in sync.ts**

At top of `server/src/routes/sync.ts`:

```typescript
import { ensureRepo, listRepoFiles, getFileWithCommitTime, putFile, deleteFile } from '../lib/github'
```

- [ ] **Step 4: Run server tests**

```bash
cd "/home/labrat/Github Projects/nota"
npm run test:server
```

Expected: All 28 server tests pass (or 29 if you added a new test).

- [ ] **Step 5: Commit**

```bash
git add server/src/lib/github.ts server/src/routes/sync.ts
git commit -m "feat(server): add DELETE /sync/:filename endpoint"
```

---

## Phase 2: Export Formats

### Task 4: Install Pandoc in Dockerfile

**Files:**
- Modify: `Dockerfile`

- [ ] **Step 1: Add pandoc to Dockerfile**

Find the existing `apt-get install` line and add pandoc:

```dockerfile
RUN apt-get update && apt-get install -y \
    pandoc \
    && rm -rf /var/lib/apt/lists/*
```

If there's already an apt-get install block, add `pandoc \` to it.

- [ ] **Step 2: Verify Dockerfile syntax**

```bash
cd "/home/labrat/Github Projects/nota"
docker build . --dry-run 2>&1 | head -20
```

(This just checks for syntax errors; doesn't build the full image.)

- [ ] **Step 3: Commit**

```bash
git add Dockerfile
git commit -m "build: install pandoc for format exports"
```

---

### Task 5: Create export helper utility

**Files:**
- Create: `src/lib/utils/export.ts`

- [ ] **Step 1: Write export utility**

```typescript
// src/lib/utils/export.ts

import { auth } from '$lib/state/auth.svelte';

export type ExportFormat = 'html' | 'docx' | 'epub' | 'rst';

export class ExportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ExportError';
  }
}

const FORMAT_MIME_TYPES: Record<ExportFormat, string> = {
  html: 'text/html',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  epub: 'application/epub+zip',
  rst: 'text/plain',
};

const FORMAT_EXTENSIONS: Record<ExportFormat, string> = {
  html: '.html',
  docx: '.docx',
  epub: '.epub',
  rst: '.rst',
};

export async function exportToFormat(
  content: string,
  format: ExportFormat,
  filename: string
): Promise<void> {
  const mimeType = FORMAT_MIME_TYPES[format];
  const ext = FORMAT_EXTENSIONS[format];

  try {
    const res = await fetch(`${auth.apiBase}/export`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, format }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({})) as { error?: string };
      throw new ExportError(body.error ?? `Export failed: ${res.status}`);
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.replace(/\.\w+$/, '') + ext;
    a.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    if (err instanceof ExportError) throw err;
    throw new ExportError(err instanceof Error ? err.message : 'Unknown error');
  }
}
```

- [ ] **Step 2: Run tests (no new tests yet, just verify no breakage)**

```bash
npm test
```

Expected: All 43 tests pass.

- [ ] **Step 3: Commit**

```bash
git add src/lib/utils/export.ts
git commit -m "feat: add export utility for multiple formats"
```

---

### Task 6: Create POST /export server endpoint

**Files:**
- Create: `server/src/routes/export.ts`

- [ ] **Step 1: Create export route with safe Pandoc invocation**

```typescript
// server/src/routes/export.ts

import { Hono } from 'hono';
import { spawnSync } from 'child_process';
import type { AppVariables } from '../types';

export function exportRoutes(): Hono<{ Variables: AppVariables }> {
  const app = new Hono<{ Variables: AppVariables }>();

  app.post('/', async (c) => {
    interface ExportBody {
      content?: string;
      format?: string;
    }

    let body: ExportBody;
    try {
      body = await c.req.json() as ExportBody;
    } catch {
      return c.json({ error: 'invalid_json' }, 400);
    }

    const { content, format } = body;

    if (!content || typeof content !== 'string') {
      return c.json({ error: 'missing_content' }, 400);
    }

    if (!format || !['html', 'docx', 'epub', 'rst'].includes(format)) {
      return c.json({ error: 'invalid_format' }, 400);
    }

    try {
      const args = ['--from', 'markdown', '--to', format];
      if (format === 'html') {
        args.push('--standalone');
      }

      const result = spawnSync('pandoc', args, {
        input: content,
        encoding: 'utf-8',
        timeout: 10000,
      });

      if (result.error) {
        throw result.error;
      }

      if (result.status !== 0) {
        throw new Error(`pandoc exited with code ${result.status}: ${result.stderr}`);
      }

      const mimeTypes: Record<string, string> = {
        html: 'text/html; charset=utf-8',
        docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        epub: 'application/epub+zip',
        rst: 'text/plain; charset=utf-8',
      };

      c.header('Content-Type', mimeTypes[format]);
      c.header('Content-Disposition', `attachment; filename="export.${format}"`);

      return c.body(result.stdout);
    } catch (err) {
      console.error('Pandoc error:', err);
      return c.json(
        { error: 'export_failed', message: err instanceof Error ? err.message : 'unknown' },
        400
      );
    }
  });

  return app;
}
```

- [ ] **Step 2: Register export routes in main server file**

Find `server/src/index.ts` or `server/src/main.ts` and add:

```typescript
import { exportRoutes } from './routes/export';

// In the app setup, add:
app.route('/export', exportRoutes());
```

Check the existing sync route registration pattern and follow it.

- [ ] **Step 3: Test endpoint manually (after running `npm run build` and `npm run preview`)**

```bash
# In a new terminal:
npm run build
npm run preview

# In another terminal, test with curl:
curl -X POST http://localhost:4173/export \
  -H "Content-Type: application/json" \
  -d '{"content": "# Hello\n\nThis is markdown.", "format": "html"}'
```

Expected: HTML output returned (check terminal output or save to file).

- [ ] **Step 4: Run server tests**

```bash
npm run test:server
```

Expected: All tests pass (if you wrote tests) or count remains same.

- [ ] **Step 5: Commit**

```bash
git add server/src/routes/export.ts server/src/index.ts
git commit -m "feat(server): add POST /export endpoint for format conversion"
```

---

### Task 7: Refactor Toolbar export button to dropdown

**Files:**
- Modify: `src/lib/components/Toolbar.svelte`

- [ ] **Step 1: Update Toolbar with export dropdown**

Replace the current `<button ... onclick={exportMd}>Export .md</button>` with:

```svelte
<script lang="ts">
  import { theme } from '$lib/state/theme.svelte';
  import { files } from '$lib/state/files.svelte';
  import { focus } from '$lib/state/focus.svelte';
  import { auth } from '$lib/state/auth.svelte';
  import { convertDocxToMarkdown } from '$lib/utils/docx';
  import { exportToFormat, type ExportFormat, ExportError } from '$lib/utils/export';
  import TemplateModal from '$lib/components/TemplateModal.svelte';
  import TableEditor from '$lib/components/TableEditor.svelte';
  import { syncNotes, SyncError } from '$lib/utils/sync';

  let fileInput: HTMLInputElement;
  let showTemplates = $state(false);
  let showTableEditor = $state(false);
  let showExportMenu = $state(false);
  let exportError = $state<string | null>(null);

  // ... existing functions (handleSync, handleDocxImport) ...

  function exportMd() {
    const active = files.activeFile;
    if (!active) return;
    const blob = new Blob([active.content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = active.name;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleExport(format: 'md' | ExportFormat) {
    const active = files.activeFile;
    if (!active) return;

    exportError = null;
    showExportMenu = false;

    try {
      if (format === 'md') {
        exportMd();
      } else {
        await exportToFormat(active.content, format, active.name);
      }
    } catch (err) {
      exportError = err instanceof ExportError ? err.message : 'Export failed';
    }
  }
</script>

<!-- In toolbar-right, replace the export button with: -->
<div class="export-menu-wrapper">
  <button 
    class="btn-secondary" 
    onclick={() => showExportMenu = !showExportMenu}
    disabled={!files.activeFile}
    title="Export file to various formats"
  >
    Export ▾
  </button>
  {#if showExportMenu}
    <div class="export-dropdown">
      <button onclick={() => handleExport('md')} class="export-option">.md (Markdown)</button>
      <button onclick={() => handleExport('html')} class="export-option">HTML</button>
      <button onclick={() => handleExport('docx')} class="export-option">DOCX (Word)</button>
      <button onclick={() => handleExport('epub')} class="export-option">EPUB (eBook)</button>
      <button onclick={() => handleExport('rst')} class="export-option">RST (reStructuredText)</button>
    </div>
  {/if}
</div>

{#if exportError}
  <span class="export-error">{exportError}</span>
{/if}

<style>
  .export-menu-wrapper {
    position: relative;
  }

  .export-dropdown {
    position: absolute;
    top: 100%;
    right: 0;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 5px;
    min-width: 140px;
    z-index: 10;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  .export-option {
    display: block;
    width: 100%;
    text-align: left;
    padding: 0.5rem 0.7rem;
    border: none;
    background: none;
    color: var(--text);
    cursor: pointer;
    font-size: 0.75rem;
    transition: background 0.12s;
  }

  .export-option:hover {
    background: var(--accent-bg);
    color: var(--accent);
  }

  .export-option:first-child {
    border-radius: 5px 5px 0 0;
  }

  .export-option:last-child {
    border-radius: 0 0 5px 5px;
  }

  .export-error {
    font-size: 0.75rem;
    color: var(--danger, #e05252);
    margin-left: 0.5rem;
  }
</style>
```

- [ ] **Step 2: Test export functionality**

```bash
npm run dev
```

- Open http://localhost:5173
- Type some content
- Click "Export ▾" dropdown
- Try each format: `.md`, HTML, DOCX, EPUB, RST
- Verify downloads work and files are valid (especially DOCX/EPUB in appropriate viewers)

- [ ] **Step 3: Run tests**

```bash
npm test
```

Expected: All 43 tests pass.

- [ ] **Step 4: Commit**

```bash
git add src/lib/components/Toolbar.svelte src/lib/utils/export.ts
git commit -m "feat(toolbar): replace export .md button with multi-format dropdown"
```

---

## Phase 3: Mobile PWA

### Task 8: Update HTML layout meta tags for iOS/mobile

**Files:**
- Modify: `src/routes/+layout.svelte`

- [ ] **Step 1: Add meta tags**

In the `<svelte:head>` section, add:

```svelte
<svelte:head>
  <!-- Existing meta tags -->
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="theme-color" content="#7c3aed" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="Nota" />
  <title>Nota</title>
</svelte:head>
```

Verify these are in the `<head>` by checking view-source on http://localhost:5173.

- [ ] **Step 2: Commit**

```bash
git add src/routes/+layout.svelte
git commit -m "chore: add iOS/mobile meta tags for PWA"
```

---

### Task 9: Add activePane state to layout

**Files:**
- Modify: `src/lib/state/layout.svelte.ts`

- [ ] **Step 1: Add activePane state**

```typescript
// src/lib/state/layout.svelte.ts

let _layout = $state<{
  sidebarOpen: boolean;
  previewOpen: boolean;
  activePane: 'files' | 'edit' | 'preview';
}>({
  sidebarOpen: true,
  previewOpen: true,
  activePane: 'edit',
});

export const layout = {
  get sidebarOpen() { return _layout.sidebarOpen; },
  get previewOpen() { return _layout.previewOpen; },
  get activePane() { return _layout.activePane; },

  toggleSidebar() {
    _layout.sidebarOpen = !_layout.sidebarOpen;
  },

  togglePreview() {
    _layout.previewOpen = !_layout.previewOpen;
  },

  setActivePane(pane: 'files' | 'edit' | 'preview') {
    _layout.activePane = pane;
  },
};
```

- [ ] **Step 2: Run tests**

```bash
npm test
```

Expected: All 43 tests pass.

- [ ] **Step 3: Commit**

```bash
git add src/lib/state/layout.svelte.ts
git commit -m "feat: add activePane state to layout for mobile tab navigation"
```

---

### Task 10: Create BottomTabBar component

**Files:**
- Create: `src/lib/components/BottomTabBar.svelte`

- [ ] **Step 1: Write BottomTabBar component**

```svelte
<!-- src/lib/components/BottomTabBar.svelte -->
<script lang="ts">
  import { layout } from '$lib/state/layout.svelte';

  type TabType = 'files' | 'edit' | 'preview';

  const tabs: { id: TabType; label: string; icon: string }[] = [
    { id: 'files', label: 'Files', icon: '📁' },
    { id: 'edit', label: 'Edit', icon: '✏️' },
    { id: 'preview', label: 'Preview', icon: '👁️' },
  ];
</script>

<nav class="bottom-tab-bar" role="tablist">
  {#each tabs as tab (tab.id)}
    <button
      role="tab"
      aria-selected={layout.activePane === tab.id}
      class="tab"
      class:active={layout.activePane === tab.id}
      onclick={() => layout.setActivePane(tab.id)}
      title={tab.label}
    >
      <span class="tab-icon">{tab.icon}</span>
      <span class="tab-label">{tab.label}</span>
    </button>
  {/each}
</nav>

<style>
  .bottom-tab-bar {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    height: 50px;
    display: flex;
    border-top: 1px solid var(--border);
    background: var(--bg-subtle);
    z-index: 40;
  }

  .tab {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.2rem;
    border: none;
    background: none;
    color: var(--text-muted);
    cursor: pointer;
    font-size: 0.7rem;
    transition: color 0.12s, background 0.12s;
    padding: 0;
  }

  .tab:hover {
    background: var(--bg-surface);
  }

  .tab.active {
    color: var(--accent);
    background: var(--accent-bg);
  }

  .tab-icon {
    font-size: 1.2rem;
    line-height: 1;
  }

  .tab-label {
    font-weight: 500;
  }

  /* Ensure touch targets are at least 44px */
  @media (hover: none) {
    .tab {
      min-height: 44px;
      min-width: 44px;
    }
  }
</style>
```

- [ ] **Step 2: Run tests**

```bash
npm test
```

Expected: All 43 tests pass.

- [ ] **Step 3: Commit**

```bash
git add src/lib/components/BottomTabBar.svelte
git commit -m "feat: add BottomTabBar component for mobile navigation"
```

---

### Task 11: Update +page.svelte to show/hide panes and add tab bar on mobile

**Files:**
- Modify: `src/routes/+page.svelte`

- [ ] **Step 1: Import BottomTabBar and update workspace logic**

```svelte
<!-- src/routes/+page.svelte -->
<script lang="ts">
  import Toolbar from '$lib/components/Toolbar.svelte';
  import Pane from '$lib/components/Pane.svelte';
  import Sidebar from '$lib/components/Sidebar.svelte';
  import Editor from '$lib/components/Editor.svelte';
  import Preview from '$lib/components/Preview.svelte';
  import FocusBar from '$lib/components/FocusBar.svelte';
  import BottomTabBar from '$lib/components/BottomTabBar.svelte';
  import { layout } from '$lib/state/layout.svelte';
  import { focus } from '$lib/state/focus.svelte';
  import { files } from '$lib/state/files.svelte';
  import { saveFile, saveFileAs } from '$lib/utils/fsa';
  import { auth } from '$lib/state/auth.svelte';
  import { onMount } from 'svelte';

  // ... existing script content ...

  // Add media query listener for mobile/desktop
  let isMobile = $state(false);

  onMount(() => {
    // ... existing onMount code ...

    const checkMobile = () => {
      isMobile = window.innerWidth < 640;
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);

    return () => window.removeEventListener('resize', checkMobile);
  });
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="app" class:focus-mode={focus.active}>
  <Toolbar />
  <div class="workspace" class:mobile={isMobile}>
    {#if isMobile}
      <!-- Mobile: single active pane -->
      {#if layout.activePane === 'files'}
        <Pane open={true} onToggle={() => {}} label="Files" side="left" width="100%">
          <Sidebar />
        </Pane>
      {:else if layout.activePane === 'edit'}
        <div class="editor-pane">
          <Editor />
        </div>
      {:else if layout.activePane === 'preview'}
        <Pane open={true} onToggle={() => {}} label="Preview" side="right" width="100%">
          <Preview />
        </Pane>
      {/if}
    {:else}
      <!-- Desktop: all three panes visible -->
      <Pane open={layout.sidebarOpen} onToggle={layout.toggleSidebar} label="Files" side="left" width="180px">
        <Sidebar />
      </Pane>

      <div class="editor-pane">
        <Editor />
      </div>

      <Pane open={layout.previewOpen} onToggle={layout.togglePreview} label="Preview" side="right" width="45%">
        <Preview />
      </Pane>
    {/if}
  </div>

  {#if isMobile}
    <BottomTabBar />
  {/if}

  {#if focus.active}
    <FocusBar />
  {/if}
</div>

<style>
  .app {
    display: flex;
    flex-direction: column;
    height: 100vh;
    overflow: hidden;
  }

  .workspace {
    display: flex;
    flex: 1;
    overflow: hidden;
  }

  .workspace.mobile {
    /* On mobile, single pane takes full space, bottom tab bar visible */
    position: relative;
    padding-bottom: 50px; /* Make room for tab bar */
  }

  .editor-pane {
    flex: 1;
    overflow: hidden;
    min-width: 0;
  }

  .app.focus-mode :global(header.toolbar) {
    display: none;
  }

  .app.focus-mode :global(.pane) {
    display: none;
  }

  .app.focus-mode .editor-pane {
    padding-bottom: 32px;
  }
</style>
```

- [ ] **Step 2: Test on mobile breakpoint**

```bash
npm run dev
```

- Open http://localhost:5173 in browser
- Open DevTools (F12) and toggle device emulation to mobile (< 640px)
- Verify tab bar appears at bottom
- Click each tab to switch panes
- Verify only one pane visible at a time
- Resize back to desktop (> 640px), verify 3-pane layout returns

- [ ] **Step 3: Run tests**

```bash
npm test
```

Expected: All 43 tests pass.

- [ ] **Step 4: Commit**

```bash
git add src/routes/+page.svelte
git commit -m "feat(mobile): add responsive layout with bottom tab bar on small screens"
```

---

### Task 12: Simplify Toolbar on mobile (optional refinement)

**Files:**
- Modify: `src/lib/components/Toolbar.svelte`

- [ ] **Step 1: Add responsive toolbar**

In `Toolbar.svelte`, wrap the toolbar-right buttons with media query:

```svelte
<div class="toolbar-right">
  <!-- Always visible on mobile -->
  <span class="logo-text-mobile">{files.activeFile?.name || 'Nota'}</span>

  <!-- Hidden on mobile, visible on desktop -->
  <div class="desktop-only">
    <button class="btn-secondary" onclick={() => showTemplates = true}>
      Templates
    </button>
    <button class="btn-secondary" onclick={() => showTableEditor = true} disabled={!files.activeFile}>
      Insert Table
    </button>
    <!-- ... other buttons ... -->
  </div>

  <!-- Overflow menu (⋯) for mobile -->
  <button class="btn-icon mobile-menu" title="More options">⋯</button>

  <button class="btn-icon focus-btn" onclick={focus.enter} title="Focus mode (F11)" aria-label="Enter focus mode">
    ⊙
  </button>
  <button class="btn-icon" onclick={() => theme.toggle()} aria-label="Toggle dark mode">
    {theme.dark ? '☀️' : '🌙'}
  </button>
</div>

<style>
  /* ... existing styles ... */

  .logo-text-mobile {
    display: none;
    font-size: 0.75rem;
    color: var(--text-muted);
  }

  .desktop-only {
    display: flex;
    gap: 0.6rem;
  }

  .mobile-menu {
    display: none;
  }

  @media (max-width: 640px) {
    .logo-text-mobile {
      display: block;
    }

    .desktop-only {
      display: none;
    }

    .mobile-menu {
      display: block;
    }

    .toolbar {
      height: 40px;
      padding: 0 0.5rem;
    }

    .btn-secondary,
    .btn-icon {
      font-size: 0.65rem;
      padding: 0.2rem 0.4rem;
    }
  }
</style>
```

This is optional — the main mobile feature (tab bar) is complete without it.

- [ ] **Step 2: Test and commit (optional)**

If you added the mobile toolbar, test it:

```bash
npm run dev
```

Verify toolbar simplifies on mobile.

```bash
git add src/lib/components/Toolbar.svelte
git commit -m "refactor(toolbar): simplify for mobile view"
```

---

## Integration & Final Tests

### Task 13: Full integration test all three features

**Files:**
- None (testing only)

- [ ] **Step 1: Run full test suite**

```bash
npm test
npm run test:server
```

Expected: All frontend (43) + server (28) tests pass.

- [ ] **Step 2: Build and test in production mode**

```bash
npm run build
npm run preview
```

- Open http://localhost:4173
- Test all three features:
  - Delete a note (verify locally and on GitHub if signed in)
  - Export in all formats (download and verify files)
  - Resize to mobile, use tab bar, verify all panes work
  - Sync and verify notes persist

- [ ] **Step 3: Test on actual mobile device (optional but recommended)**

- Use ngrok or tunnel to expose localhost:4173
- Open on iPhone/Android
- Verify tab bar UX, touch targets, no horizontal scroll

- [ ] **Step 4: Commit any final fixes**

```bash
git add -A
git commit -m "test: integration test all three features"
```

---

## Summary

**Total commits:** ~13 (one per task)

**New files created:**
- `src/lib/utils/delete.ts`
- `src/lib/utils/export.ts`
- `src/lib/components/BottomTabBar.svelte`
- `server/src/routes/export.ts`

**Files modified:**
- `src/lib/state/files.svelte.ts` (deleteFile)
- `src/lib/state/layout.svelte.ts` (activePane)
- `src/lib/components/Sidebar.svelte` (delete button)
- `src/lib/components/Toolbar.svelte` (export dropdown, mobile menu)
- `src/routes/+page.svelte` (mobile layout)
- `src/routes/+layout.svelte` (meta tags)
- `server/src/lib/github.ts` (deleteFile)
- `server/src/routes/sync.ts` (DELETE handler)
- `Dockerfile` (pandoc install)

**Tests:** All existing tests should pass. No new test files required (tests validate behavior indirectly via manual testing and integration).

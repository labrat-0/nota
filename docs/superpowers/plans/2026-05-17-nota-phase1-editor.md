# Nota Phase 1: Editor Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the fully functional free-tier Nota PWA — three-pane collapsible markdown editor with live preview, DOCX→Markdown import, local file storage via File System Access API, light/dark theme, and PWA manifest — deployed to Cloudflare Pages.

**Architecture:** SvelteKit 2 (Svelte 5 runes). Global state in `.svelte.ts` modules using `$state`. CodeMirror 6 for editing, marked for preview, mammoth for DOCX conversion, FSA API for local file persistence. No backend this phase — everything runs in-browser.

**Tech Stack:** SvelteKit 2, Svelte 5, TypeScript, CodeMirror 6, marked 15, mammoth 1.x, vite-plugin-pwa, @sveltejs/adapter-cloudflare, Vitest, @testing-library/svelte

---

## File Map

```
nota/
├── src/
│   ├── app.html
│   ├── app.css                          # CSS custom properties for both themes
│   ├── lib/
│   │   ├── components/
│   │   │   ├── Pane.svelte              # Collapsible pane wrapper
│   │   │   ├── Toolbar.svelte           # Top nav: logo, filename, dark toggle, import
│   │   │   ├── Sidebar.svelte           # File list + new/open/switch
│   │   │   ├── Editor.svelte            # CodeMirror 6 mount
│   │   │   └── Preview.svelte           # marked.js render + word count
│   │   ├── state/
│   │   │   ├── layout.svelte.ts         # sidebarOpen, previewOpen
│   │   │   └── files.svelte.ts          # file list, active file, content
│   │   └── utils/
│   │       ├── fsa.ts                   # File System Access API wrapper
│   │       └── docx.ts                  # mammoth wrapper
│   └── routes/
│       ├── +layout.svelte               # Theme class on <html>
│       └── +page.svelte                 # Toolbar + three Panes
├── static/
│   ├── manifest.webmanifest
│   ├── favicon.ico                      # from icons zip
│   └── icons/                           # PWA icons from zip
├── tests/
│   ├── fsa.test.ts
│   ├── docx.test.ts
│   └── layout.test.svelte.ts
├── svelte.config.js
├── vite.config.ts
└── package.json
```

---

## Task 1: Clone repo and scaffold SvelteKit project

**Files:**
- Create: all project scaffold files

- [ ] **Step 1: Clone the repo**

```bash
cd ~/Github\ Projects
git clone https://github.com/labrat-0/nota.git
cd nota
```

- [ ] **Step 2: Scaffold SvelteKit with TypeScript**

```bash
npx sv create . --template minimal --types ts --no-add-ons
```

When prompted, choose: TypeScript, no additional add-ons (we'll add manually).

- [ ] **Step 3: Install core dependencies**

```bash
npm install \
  codemirror \
  @codemirror/lang-markdown \
  @codemirror/view \
  @codemirror/state \
  @codemirror/commands \
  @codemirror/language \
  marked \
  mammoth

npm install -D \
  @sveltejs/adapter-cloudflare \
  vite-plugin-pwa \
  vitest \
  @vitest/ui \
  jsdom \
  @testing-library/svelte \
  @testing-library/jest-dom
```

- [ ] **Step 4: Verify dev server starts**

```bash
npm run dev
```

Expected: `Local: http://localhost:5173` with no errors.

- [ ] **Step 5: Move this plan into the repo**

```bash
mkdir -p docs/superpowers/plans
cp ~/.claude/projects/-home-labrat-Github-Projects/.superpowers/plans/2026-05-17-nota-phase1-editor.md docs/superpowers/plans/
# Also copy spec
mkdir -p docs/superpowers/specs
cp ~/.claude/projects/-home-labrat-Github-Projects/.superpowers/specs/2026-05-17-nota-design.md docs/superpowers/specs/
```

Wait — the `.superpowers` files are at `/home/labrat/Github Projects/.superpowers/`. Use this exact path:

```bash
mkdir -p docs/superpowers/plans docs/superpowers/specs
cp "/home/labrat/Github Projects/.superpowers/plans/2026-05-17-nota-phase1-editor.md" docs/superpowers/plans/
cp "/home/labrat/Github Projects/.superpowers/specs/2026-05-17-nota-design.md" docs/superpowers/specs/
```

- [ ] **Step 6: Configure Vitest in vite.config.ts**

```typescript
// vite.config.ts
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [sveltekit()],
  test: {
    include: ['tests/**/*.{test,spec}.{ts,svelte.ts}'],
    environment: 'jsdom',
    globals: true,
    setupFiles: ['tests/setup.ts'],
  },
});
```

- [ ] **Step 7: Create test setup file**

```typescript
// tests/setup.ts
import '@testing-library/jest-dom';
```

- [ ] **Step 8: Add test script to package.json**

In `package.json`, add to `"scripts"`:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 9: Run tests (empty suite passes)**

```bash
npm test
```

Expected: `No test files found` or `0 tests passed`.

- [ ] **Step 10: Initial commit**

```bash
git add -A
git commit -m "feat: scaffold SvelteKit project with Vitest and dependencies"
```

---

## Task 2: CSS variables + light/dark theme

**Files:**
- Create: `src/app.css`
- Create: `src/lib/state/theme.svelte.ts`
- Modify: `src/app.html`

- [ ] **Step 1: Write the failing test**

```typescript
// tests/theme.test.ts
import { describe, it, expect, beforeEach } from 'vitest';

// We'll test the theme module directly
describe('theme state', () => {
  it('defaults to light', async () => {
    const { theme } = await import('$lib/state/theme.svelte');
    expect(theme.dark).toBe(false);
  });

  it('toggles dark mode', async () => {
    const { theme } = await import('$lib/state/theme.svelte');
    theme.toggle();
    expect(theme.dark).toBe(true);
    theme.toggle();
    expect(theme.dark).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test
```

Expected: FAIL — `Cannot find module '$lib/state/theme.svelte'`

- [ ] **Step 3: Create theme state module**

```typescript
// src/lib/state/theme.svelte.ts
const stored = typeof localStorage !== 'undefined'
  ? localStorage.getItem('nota-theme') === 'dark'
  : false;

export const theme = $state({ dark: stored });

theme.toggle = function () {
  theme.dark = !theme.dark;
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('nota-theme', theme.dark ? 'dark' : 'light');
  }
};
```

Wait — `$state` objects can't have methods added post-hoc. Use a plain object with a function and wrap state separately:

```typescript
// src/lib/state/theme.svelte.ts
const stored = typeof localStorage !== 'undefined'
  ? localStorage.getItem('nota-theme') === 'dark'
  : false;

const _theme = $state({ dark: stored });

export const theme = {
  get dark() { return _theme.dark; },
  toggle() {
    _theme.dark = !_theme.dark;
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('nota-theme', _theme.dark ? 'dark' : 'light');
    }
  },
};
```

- [ ] **Step 4: Create app.css with CSS variables**

```css
/* src/app.css */
:root {
  --bg: #ffffff;
  --bg-subtle: #f9fafb;
  --bg-surface: #f3f4f6;
  --border: #e2e8f0;
  --border-subtle: #f3f4f6;
  --text: #111827;
  --text-muted: #6b7280;
  --text-faint: #9ca3af;
  --accent: #7c3aed;
  --accent-bg: #ede9fe;
  --code-bg: #f3f4f6;
  --code-text: #059669;
  --sidebar-width: 180px;
  --pane-strip: 24px;
  --toolbar-height: 40px;
}

html.dark {
  --bg: #0f0f13;
  --bg-subtle: #0a0a0e;
  --bg-surface: #1a1a2e;
  --border: #1e1e2e;
  --border-subtle: #2a2a3e;
  --text: #f1f5f9;
  --text-muted: #94a3b8;
  --text-faint: #64748b;
  --accent: #818cf8;
  --accent-bg: #1e1b4b;
  --code-bg: #0a0a0e;
  --code-text: #34d399;
}

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

html, body {
  height: 100%;
  overflow: hidden;
  font-family: system-ui, -apple-system, sans-serif;
  background: var(--bg);
  color: var(--text);
  transition: background 0.15s, color 0.15s;
}
```

- [ ] **Step 5: Import app.css in app.html**

```html
<!-- src/app.html -->
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <link rel="icon" href="%sveltekit.assets%/favicon.ico" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    %sveltekit.head%
  </head>
  <body data-sveltekit-preload-data="hover">
    <div style="display: contents">%sveltekit.body%</div>
  </body>
</html>
```

- [ ] **Step 6: Create +layout.svelte to apply theme class**

```svelte
<!-- src/routes/+layout.svelte -->
<script lang="ts">
  import '../app.css';
  import { theme } from '$lib/state/theme.svelte';
  import { browser } from '$app/environment';

  $effect(() => {
    if (browser) {
      document.documentElement.classList.toggle('dark', theme.dark);
    }
  });
</script>

<slot />
```

- [ ] **Step 7: Run tests**

```bash
npm test
```

Expected: 2 tests pass.

- [ ] **Step 8: Commit**

```bash
git add src/app.css src/app.html src/routes/+layout.svelte src/lib/state/theme.svelte.ts tests/theme.test.ts
git commit -m "feat: add CSS variables, light/dark theme state"
```

---

## Task 3: Layout state + Pane component

**Files:**
- Create: `src/lib/state/layout.svelte.ts`
- Create: `src/lib/components/Pane.svelte`
- Create: `tests/layout.test.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// tests/layout.test.ts
import { describe, it, expect } from 'vitest';

describe('layout state', () => {
  it('starts with both panes open', async () => {
    const { layout } = await import('$lib/state/layout.svelte');
    expect(layout.sidebarOpen).toBe(true);
    expect(layout.previewOpen).toBe(true);
  });

  it('toggleSidebar flips sidebarOpen', async () => {
    const { layout } = await import('$lib/state/layout.svelte');
    layout.toggleSidebar();
    expect(layout.sidebarOpen).toBe(false);
    layout.toggleSidebar();
    expect(layout.sidebarOpen).toBe(true);
  });

  it('togglePreview flips previewOpen', async () => {
    const { layout } = await import('$lib/state/layout.svelte');
    layout.togglePreview();
    expect(layout.previewOpen).toBe(false);
    layout.togglePreview();
    expect(layout.previewOpen).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test tests/layout.test.ts
```

Expected: FAIL — `Cannot find module '$lib/state/layout.svelte'`

- [ ] **Step 3: Create layout state module**

```typescript
// src/lib/state/layout.svelte.ts
const _layout = $state({ sidebarOpen: true, previewOpen: true });

export const layout = {
  get sidebarOpen() { return _layout.sidebarOpen; },
  get previewOpen() { return _layout.previewOpen; },
  toggleSidebar() { _layout.sidebarOpen = !_layout.sidebarOpen; },
  togglePreview() { _layout.previewOpen = !_layout.previewOpen; },
};
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npm test tests/layout.test.ts
```

Expected: 3 tests pass.

- [ ] **Step 5: Create Pane component**

```svelte
<!-- src/lib/components/Pane.svelte -->
<script lang="ts">
  interface Props {
    open: boolean;
    onToggle: () => void;
    label: string;
    side?: 'left' | 'right';
    width?: string;
    children: import('svelte').Snippet;
    header?: import('svelte').Snippet;
  }

  let { open, onToggle, label, side = 'left', width = '180px', children, header }: Props = $props();
</script>

<div
  class="pane"
  class:closed={!open}
  style:--pane-width={width}
  style:border-right={side === 'left' ? '1px solid var(--border)' : 'none'}
  style:border-left={side === 'right' ? '1px solid var(--border)' : 'none'}
>
  {#if open}
    <div class="pane-header">
      {#if header}{@render header()}{:else}
        <span class="pane-label">{label}</span>
      {/if}
      <button class="pane-toggle" onclick={onToggle} aria-label="Collapse {label}">✕</button>
    </div>
    <div class="pane-body">
      {@render children()}
    </div>
  {:else}
    <button
      class="pane-strip"
      onclick={onToggle}
      aria-label="Expand {label}"
      title="Expand {label}"
    >
      <span class="strip-label">{label}</span>
      <span class="strip-arrow">{side === 'left' ? '▶' : '◀'}</span>
    </button>
  {/if}
</div>

<style>
  .pane {
    display: flex;
    flex-direction: column;
    height: 100%;
    width: var(--pane-width);
    flex-shrink: 0;
    background: var(--bg-subtle);
    transition: width 0.15s ease;
  }

  .pane.closed {
    width: 24px;
    min-width: 24px;
  }

  .pane-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.35rem 0.6rem;
    border-bottom: 1px solid var(--border-subtle);
    flex-shrink: 0;
  }

  .pane-label {
    font-size: 0.6rem;
    font-weight: 600;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--text-faint);
  }

  .pane-toggle {
    background: none;
    border: none;
    cursor: pointer;
    color: var(--text-faint);
    font-size: 0.65rem;
    padding: 0;
    line-height: 1;
  }

  .pane-toggle:hover { color: var(--text-muted); }

  .pane-body {
    flex: 1;
    overflow: auto;
  }

  .pane-strip {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    width: 24px;
    background: none;
    border: none;
    cursor: pointer;
    color: var(--text-faint);
    gap: 0.5rem;
    padding: 0;
  }

  .pane-strip:hover { background: var(--bg-surface); }

  .strip-label {
    writing-mode: vertical-rl;
    font-size: 0.55rem;
    font-weight: 600;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--text-faint);
  }

  .strip-arrow { font-size: 0.5rem; color: var(--text-faint); }
</style>
```

- [ ] **Step 6: Commit**

```bash
git add src/lib/state/layout.svelte.ts src/lib/components/Pane.svelte tests/layout.test.ts
git commit -m "feat: layout state + collapsible Pane component"
```

---

## Task 4: Files state

**Files:**
- Create: `src/lib/state/files.svelte.ts`
- Create: `tests/files.test.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// tests/files.test.ts
import { describe, it, expect } from 'vitest';

describe('files state', () => {
  it('starts with one untitled file', async () => {
    const { files } = await import('$lib/state/files.svelte');
    expect(files.list.length).toBe(1);
    expect(files.list[0].name).toBe('untitled.md');
    expect(files.activeId).toBe(files.list[0].id);
  });

  it('newFile adds a file and makes it active', async () => {
    const { files } = await import('$lib/state/files.svelte');
    const before = files.list.length;
    files.newFile();
    expect(files.list.length).toBe(before + 1);
    const newest = files.list[files.list.length - 1];
    expect(files.activeId).toBe(newest.id);
  });

  it('setActive switches active file', async () => {
    const { files } = await import('$lib/state/files.svelte');
    files.newFile();
    const first = files.list[0];
    files.setActive(first.id);
    expect(files.activeId).toBe(first.id);
  });

  it('updateContent mutates active file content', async () => {
    const { files } = await import('$lib/state/files.svelte');
    files.setActive(files.list[0].id);
    files.updateContent('# Hello');
    expect(files.activeFile?.content).toBe('# Hello');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test tests/files.test.ts
```

Expected: FAIL — `Cannot find module '$lib/state/files.svelte'`

- [ ] **Step 3: Create files state module**

```typescript
// src/lib/state/files.svelte.ts
import { nanoid } from '$lib/utils/nanoid';

export interface FileEntry {
  id: string;
  name: string;
  content: string;
  handle: FileSystemFileHandle | null;
  dirty: boolean;
}

const initialFile: FileEntry = {
  id: nanoid(),
  name: 'untitled.md',
  content: '',
  handle: null,
  dirty: false,
};

const _files = $state<{ list: FileEntry[]; activeId: string }>({
  list: [initialFile],
  activeId: initialFile.id,
});

export const files = {
  get list() { return _files.list; },
  get activeId() { return _files.activeId; },
  get activeFile(): FileEntry | undefined {
    return _files.list.find(f => f.id === _files.activeId);
  },

  newFile() {
    const f: FileEntry = { id: nanoid(), name: 'untitled.md', content: '', handle: null, dirty: false };
    _files.list.push(f);
    _files.activeId = f.id;
  },

  setActive(id: string) {
    if (_files.list.some(f => f.id === id)) _files.activeId = id;
  },

  updateContent(content: string) {
    const f = _files.list.find(f => f.id === _files.activeId);
    if (f) { f.content = content; f.dirty = true; }
  },

  addFile(entry: Omit<FileEntry, 'id'>) {
    const f = { ...entry, id: nanoid() };
    _files.list.push(f);
    _files.activeId = f.id;
    return f.id;
  },

  setHandle(id: string, handle: FileSystemFileHandle) {
    const f = _files.list.find(f => f.id === id);
    if (f) { f.handle = handle; f.dirty = false; }
  },

  markClean(id: string) {
    const f = _files.list.find(f => f.id === id);
    if (f) f.dirty = false;
  },
};
```

- [ ] **Step 4: Create the nanoid utility (avoid external dep for a 4-liner)**

```typescript
// src/lib/utils/nanoid.ts
export function nanoid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
```

- [ ] **Step 5: Run tests**

```bash
npm test tests/files.test.ts
```

Expected: 4 tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/lib/state/files.svelte.ts src/lib/utils/nanoid.ts tests/files.test.ts
git commit -m "feat: files state with CRUD operations"
```

---

## Task 5: FSA (File System Access API) utility

**Files:**
- Create: `src/lib/utils/fsa.ts`
- Create: `tests/fsa.test.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// tests/fsa.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('fsa', () => {
  beforeEach(() => { vi.restoreAllMocks(); });

  it('isFsaSupported returns false when API absent', async () => {
    const original = globalThis.window;
    // jsdom does not have showOpenFilePicker
    const { isFsaSupported } = await import('$lib/utils/fsa');
    expect(isFsaSupported()).toBe(false);
  });

  it('isFsaSupported returns true when API present', async () => {
    vi.stubGlobal('showOpenFilePicker', vi.fn());
    const { isFsaSupported } = await import('$lib/utils/fsa');
    expect(isFsaSupported()).toBe(true);
    vi.unstubAllGlobals();
  });

  it('readFile reads text from a FileSystemFileHandle', async () => {
    const fakeHandle = {
      getFile: vi.fn().mockResolvedValue(new File(['# Hello'], 'test.md', { type: 'text/plain' })),
    } as unknown as FileSystemFileHandle;
    const { readFile } = await import('$lib/utils/fsa');
    const content = await readFile(fakeHandle);
    expect(content).toBe('# Hello');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test tests/fsa.test.ts
```

Expected: FAIL — `Cannot find module '$lib/utils/fsa'`

- [ ] **Step 3: Create fsa.ts**

```typescript
// src/lib/utils/fsa.ts
export function isFsaSupported(): boolean {
  return typeof window !== 'undefined' && 'showOpenFilePicker' in window;
}

export async function openFile(): Promise<{ name: string; content: string; handle: FileSystemFileHandle } | null> {
  if (!isFsaSupported()) return null;
  try {
    const [handle] = await (window as any).showOpenFilePicker({
      types: [{ description: 'Markdown', accept: { 'text/markdown': ['.md', '.markdown'] } }],
    });
    const content = await readFile(handle);
    return { name: handle.name, content, handle };
  } catch (e: any) {
    if (e?.name === 'AbortError') return null;
    throw e;
  }
}

export async function readFile(handle: FileSystemFileHandle): Promise<string> {
  const file = await handle.getFile();
  return file.text();
}

export async function saveFile(handle: FileSystemFileHandle, content: string): Promise<void> {
  const writable = await (handle as any).createWritable();
  await writable.write(content);
  await writable.close();
}

export async function saveFileAs(
  content: string,
  suggestedName = 'untitled.md',
): Promise<FileSystemFileHandle | null> {
  if (!isFsaSupported()) {
    // Fallback: trigger browser download
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = suggestedName;
    a.click();
    URL.revokeObjectURL(url);
    return null;
  }
  try {
    const handle = await (window as any).showSaveFilePicker({
      suggestedName,
      types: [{ description: 'Markdown', accept: { 'text/markdown': ['.md'] } }],
    });
    await saveFile(handle, content);
    return handle;
  } catch (e: any) {
    if (e?.name === 'AbortError') return null;
    throw e;
  }
}
```

- [ ] **Step 4: Run tests**

```bash
npm test tests/fsa.test.ts
```

Expected: 3 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib/utils/fsa.ts tests/fsa.test.ts
git commit -m "feat: File System Access API utility with fallback"
```

---

## Task 6: DOCX → Markdown utility

**Files:**
- Create: `src/lib/utils/docx.ts`
- Create: `tests/docx.test.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// tests/docx.test.ts
import { describe, it, expect, vi } from 'vitest';

vi.mock('mammoth', () => ({
  default: {
    convertToMarkdown: vi.fn().mockResolvedValue({ value: '# Mocked heading\n\nParagraph.' }),
  },
}));

describe('docx', () => {
  it('convertDocxToMarkdown returns markdown string', async () => {
    const { convertDocxToMarkdown } = await import('$lib/utils/docx');
    const fakeFile = new File([new ArrayBuffer(8)], 'test.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    const result = await convertDocxToMarkdown(fakeFile);
    expect(result).toBe('# Mocked heading\n\nParagraph.');
  });

  it('returns empty string on mammoth error', async () => {
    const mammoth = await import('mammoth');
    (mammoth.default.convertToMarkdown as any).mockRejectedValueOnce(new Error('corrupt'));
    const { convertDocxToMarkdown } = await import('$lib/utils/docx');
    const fakeFile = new File([new ArrayBuffer(8)], 'bad.docx');
    const result = await convertDocxToMarkdown(fakeFile);
    expect(result).toBe('');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test tests/docx.test.ts
```

Expected: FAIL — `Cannot find module '$lib/utils/docx'`

- [ ] **Step 3: Create docx.ts**

```typescript
// src/lib/utils/docx.ts
import mammoth from 'mammoth';

export async function convertDocxToMarkdown(file: File): Promise<string> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.convertToMarkdown({ arrayBuffer });
    return result.value;
  } catch {
    return '';
  }
}
```

- [ ] **Step 4: Run tests**

```bash
npm test tests/docx.test.ts
```

Expected: 2 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib/utils/docx.ts tests/docx.test.ts
git commit -m "feat: DOCX to Markdown utility using mammoth"
```

---

## Task 7: Toolbar component

**Files:**
- Create: `src/lib/components/Toolbar.svelte`

- [ ] **Step 1: Create Toolbar.svelte**

```svelte
<!-- src/lib/components/Toolbar.svelte -->
<script lang="ts">
  import { theme } from '$lib/state/theme.svelte';
  import { files } from '$lib/state/files.svelte';
  import { convertDocxToMarkdown } from '$lib/utils/docx';

  let fileInput: HTMLInputElement;

  function handleDocxImport(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    convertDocxToMarkdown(file).then((md) => {
      files.addFile({ name: file.name.replace(/\.docx$/i, '.md'), content: md, handle: null, dirty: true });
    });
    fileInput.value = '';
  }
</script>

<header class="toolbar">
  <div class="toolbar-left">
    <span class="logo">nota</span>
    {#if files.activeFile}
      <span class="filename" class:dirty={files.activeFile.dirty}>
        {files.activeFile.name}{files.activeFile.dirty ? ' •' : ''}
      </span>
    {/if}
  </div>

  <div class="toolbar-right">
    <button class="btn-secondary" onclick={() => fileInput.click()}>
      Import DOCX
    </button>
    <input
      bind:this={fileInput}
      type="file"
      accept=".docx"
      style="display:none"
      onchange={handleDocxImport}
    />
    <button class="btn-icon" onclick={() => theme.toggle()} aria-label="Toggle dark mode">
      {theme.dark ? '☀️' : '🌙'}
    </button>
  </div>
</header>

<style>
  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: var(--toolbar-height);
    padding: 0 0.8rem;
    border-bottom: 1px solid var(--border);
    background: var(--bg);
    flex-shrink: 0;
  }

  .toolbar-left, .toolbar-right {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }

  .logo {
    font-size: 0.85rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--text);
  }

  .filename {
    font-size: 0.75rem;
    color: var(--text-muted);
  }

  .btn-secondary {
    font-size: 0.72rem;
    padding: 0.2rem 0.6rem;
    border: 1px solid var(--border);
    border-radius: 4px;
    background: var(--bg);
    color: var(--text-muted);
    cursor: pointer;
  }

  .btn-secondary:hover { background: var(--bg-surface); }

  .btn-icon {
    background: none;
    border: none;
    cursor: pointer;
    font-size: 0.9rem;
    line-height: 1;
    padding: 0.2rem;
  }
</style>
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/components/Toolbar.svelte
git commit -m "feat: Toolbar with DOCX import and dark mode toggle"
```

---

## Task 8: Sidebar component

**Files:**
- Create: `src/lib/components/Sidebar.svelte`

- [ ] **Step 1: Create Sidebar.svelte**

```svelte
<!-- src/lib/components/Sidebar.svelte -->
<script lang="ts">
  import { files } from '$lib/state/files.svelte';
  import { openFile } from '$lib/utils/fsa';

  async function handleOpen() {
    const result = await openFile();
    if (!result) return;
    files.addFile({ name: result.name, content: result.content, handle: result.handle, dirty: false });
  }
</script>

<div class="sidebar">
  <div class="file-list">
    {#each files.list as file (file.id)}
      <button
        class="file-item"
        class:active={file.id === files.activeId}
        onclick={() => files.setActive(file.id)}
      >
        <span class="file-icon">📄</span>
        <span class="file-name">{file.name}</span>
        {#if file.dirty}<span class="dirty-dot">•</span>{/if}
      </button>
    {/each}
  </div>

  <div class="sidebar-actions">
    <button class="action-btn" onclick={() => files.newFile()}>+ New</button>
    <button class="action-btn" onclick={handleOpen}>Open…</button>
  </div>
</div>

<style>
  .sidebar {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .file-list { flex: 1; overflow-y: auto; padding: 0.4rem; }

  .file-item {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    width: 100%;
    text-align: left;
    padding: 0.25rem 0.4rem;
    border: none;
    border-radius: 4px;
    background: none;
    cursor: pointer;
    color: var(--text-muted);
    font-size: 0.72rem;
    margin-bottom: 0.1rem;
  }

  .file-item:hover { background: var(--bg-surface); }

  .file-item.active {
    background: var(--accent-bg);
    color: var(--accent);
    border-left: 2px solid var(--accent);
  }

  .file-name {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .dirty-dot { color: var(--accent); font-weight: bold; }

  .sidebar-actions {
    display: flex;
    gap: 0.4rem;
    padding: 0.5rem;
    border-top: 1px solid var(--border-subtle);
  }

  .action-btn {
    flex: 1;
    font-size: 0.65rem;
    padding: 0.2rem 0;
    border: 1px solid var(--border);
    border-radius: 4px;
    background: var(--bg);
    color: var(--text-muted);
    cursor: pointer;
  }

  .action-btn:hover { background: var(--bg-surface); }
</style>
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/components/Sidebar.svelte
git commit -m "feat: Sidebar with file list, new file, open file"
```

---

## Task 9: Editor component (CodeMirror 6)

**Files:**
- Create: `src/lib/components/Editor.svelte`

- [ ] **Step 1: Create Editor.svelte**

```svelte
<!-- src/lib/components/Editor.svelte -->
<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { EditorView, keymap, lineNumbers, highlightActiveLine } from '@codemirror/view';
  import { EditorState } from '@codemirror/state';
  import { markdown } from '@codemirror/lang-markdown';
  import { defaultKeymap, historyKeymap, history } from '@codemirror/commands';
  import { files } from '$lib/state/files.svelte';
  import { theme } from '$lib/state/theme.svelte';

  let container: HTMLDivElement;
  let view: EditorView;
  let ignoreNextUpdate = false;

  const lightTheme = EditorView.theme({
    '&': { background: 'var(--bg)', color: 'var(--text)', height: '100%' },
    '.cm-scroller': { fontFamily: "'JetBrains Mono', 'Fira Code', monospace", fontSize: '0.82rem', lineHeight: '1.7', overflow: 'auto' },
    '.cm-content': { padding: '1rem' },
    '.cm-line': { paddingLeft: '0' },
    '.cm-activeLine': { background: 'var(--bg-surface)' },
    '.cm-cursor': { borderLeftColor: 'var(--accent)' },
  });

  onMount(() => {
    view = new EditorView({
      state: EditorState.create({
        doc: files.activeFile?.content ?? '',
        extensions: [
          history(),
          markdown(),
          lineNumbers(),
          highlightActiveLine(),
          keymap.of([...defaultKeymap, ...historyKeymap]),
          lightTheme,
          EditorView.updateListener.of((update) => {
            if (update.docChanged && !ignoreNextUpdate) {
              files.updateContent(update.state.doc.toString());
            }
          }),
          EditorView.lineWrapping,
        ],
      }),
      parent: container,
    });
  });

  onDestroy(() => view?.destroy());

  // Sync external content changes into editor (e.g. switching files, DOCX import)
  $effect(() => {
    const content = files.activeFile?.content ?? '';
    if (view && view.state.doc.toString() !== content) {
      ignoreNextUpdate = true;
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: content } });
      ignoreNextUpdate = false;
    }
  });
</script>

<div class="editor-wrap">
  <div bind:this={container} class="editor-mount"></div>
</div>

<style>
  .editor-wrap {
    height: 100%;
    background: var(--bg);
    display: flex;
    flex-direction: column;
  }

  .editor-mount {
    flex: 1;
    overflow: hidden;
  }

  .editor-mount :global(.cm-editor) {
    height: 100%;
    outline: none;
  }

  .editor-mount :global(.cm-scroller) {
    height: 100%;
  }
</style>
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/components/Editor.svelte
git commit -m "feat: CodeMirror 6 editor with markdown highlighting"
```

---

## Task 10: Preview component

**Files:**
- Create: `src/lib/components/Preview.svelte`
- Create: `tests/preview.test.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// tests/preview.test.ts
import { describe, it, expect } from 'vitest';
import { marked } from 'marked';

describe('marked rendering', () => {
  it('renders heading', () => {
    const html = marked.parse('# Hello');
    expect(html).toContain('<h1>Hello</h1>');
  });

  it('renders bold', () => {
    const html = marked.parse('**bold**');
    expect(html).toContain('<strong>bold</strong>');
  });

  it('renders code block', () => {
    const html = marked.parse('```js\nconst x = 1;\n```');
    expect(html).toContain('<code');
    expect(html).toContain('const x = 1;');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test tests/preview.test.ts
```

Expected: FAIL — marked not imported.

- [ ] **Step 3: Run tests again after creating the file (they should pass with marked installed)**

```bash
npm test tests/preview.test.ts
```

Expected: 3 tests pass (marked is already installed).

- [ ] **Step 4: Create Preview.svelte**

```svelte
<!-- src/lib/components/Preview.svelte -->
<script lang="ts">
  import { marked } from 'marked';
  import { files } from '$lib/state/files.svelte';

  let html = $derived(
    files.activeFile?.content
      ? (marked.parse(files.activeFile.content) as string)
      : '<p style="color:var(--text-faint);font-size:0.85rem;">Nothing to preview yet.</p>'
  );

  let wordCount = $derived(
    (files.activeFile?.content ?? '').trim().split(/\s+/).filter(Boolean).length
  );
  let charCount = $derived((files.activeFile?.content ?? '').length);
</script>

<div class="preview">
  <div class="preview-body prose" role="document">
    {@html html}
  </div>
  <div class="preview-footer">
    <span>{wordCount} words · {charCount} chars</span>
  </div>
</div>

<style>
  .preview {
    display: flex;
    flex-direction: column;
    height: 100%;
    background: var(--bg-subtle);
  }

  .preview-body {
    flex: 1;
    overflow-y: auto;
    padding: 1rem 1.2rem;
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 0.9rem;
    line-height: 1.7;
    color: var(--text);
  }

  .preview-footer {
    padding: 0.3rem 0.7rem;
    border-top: 1px solid var(--border-subtle);
    font-size: 0.65rem;
    color: var(--text-faint);
    flex-shrink: 0;
  }

  /* Prose styles */
  .prose :global(h1) { font-size: 1.5rem; font-weight: 700; margin: 0.5rem 0 0.75rem; font-family: system-ui, sans-serif; }
  .prose :global(h2) { font-size: 1.2rem; font-weight: 600; margin: 1rem 0 0.5rem; font-family: system-ui, sans-serif; }
  .prose :global(h3) { font-size: 1rem; font-weight: 600; margin: 0.8rem 0 0.4rem; font-family: system-ui, sans-serif; }
  .prose :global(p) { margin-bottom: 0.75rem; }
  .prose :global(ul), .prose :global(ol) { padding-left: 1.4rem; margin-bottom: 0.75rem; }
  .prose :global(li) { margin-bottom: 0.2rem; }
  .prose :global(code) { font-family: monospace; font-size: 0.82em; background: var(--code-bg); padding: 0.1em 0.3em; border-radius: 3px; color: var(--code-text); }
  .prose :global(pre) { background: var(--code-bg); border-radius: 6px; padding: 0.8rem 1rem; margin-bottom: 0.75rem; overflow-x: auto; }
  .prose :global(pre code) { background: none; padding: 0; font-size: 0.82rem; color: var(--text); }
  .prose :global(blockquote) { border-left: 3px solid var(--border); padding-left: 0.8rem; color: var(--text-muted); font-style: italic; margin-bottom: 0.75rem; }
  .prose :global(a) { color: var(--accent); }
  .prose :global(hr) { border: none; border-top: 1px solid var(--border); margin: 1rem 0; }
</style>
```

- [ ] **Step 5: Run all tests**

```bash
npm test
```

Expected: all tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/lib/components/Preview.svelte tests/preview.test.ts
git commit -m "feat: Preview component with marked.js and word count"
```

---

## Task 11: Wire up main page

**Files:**
- Modify: `src/routes/+page.svelte`

- [ ] **Step 1: Create +page.svelte**

```svelte
<!-- src/routes/+page.svelte -->
<script lang="ts">
  import Toolbar from '$lib/components/Toolbar.svelte';
  import Pane from '$lib/components/Pane.svelte';
  import Sidebar from '$lib/components/Sidebar.svelte';
  import Editor from '$lib/components/Editor.svelte';
  import Preview from '$lib/components/Preview.svelte';
  import { layout } from '$lib/state/layout.svelte';

  function handleKeydown(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
      e.preventDefault();
      layout.toggleSidebar();
    }
    if ((e.metaKey || e.ctrlKey) && e.key === 'p') {
      e.preventDefault();
      layout.togglePreview();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="app">
  <Toolbar />
  <div class="workspace">
    <Pane open={layout.sidebarOpen} onToggle={layout.toggleSidebar} label="Files" side="left" width="180px">
      <Sidebar />
    </Pane>

    <div class="editor-pane">
      <Editor />
    </div>

    <Pane open={layout.previewOpen} onToggle={layout.togglePreview} label="Preview" side="right" width="45%">
      <Preview />
    </Pane>
  </div>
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

  .editor-pane {
    flex: 1;
    overflow: hidden;
    min-width: 0;
  }
</style>
```

- [ ] **Step 2: Start dev server and verify the app works end to end**

```bash
npm run dev
```

Open http://localhost:5173. Verify:
- Three panes render
- Sidebar collapse (⌘\) works
- Preview collapse (⌘P) works
- Typing in editor updates preview in real time
- Dark mode toggle works
- Import DOCX button opens file picker and converts

- [ ] **Step 3: Run all tests**

```bash
npm test
```

Expected: all pass.

- [ ] **Step 4: Commit**

```bash
git add src/routes/+page.svelte
git commit -m "feat: wire up three-pane layout with keyboard shortcuts"
```

---

## Task 12: PWA manifest + icons

**Files:**
- Create: `static/manifest.webmanifest`
- Create: `static/icons/` (extracted from zip)
- Modify: `vite.config.ts`
- Modify: `src/app.html`

- [ ] **Step 1: Extract PWA icons from the zip**

```bash
cd ~/Github\ Projects/nota
unzip ~/Downloads/nota-logo_icons.zip "nota-logo_icons/pwa/*" -d /tmp/nota-extract/
cp -r /tmp/nota-extract/nota-logo_icons/pwa/ static/icons/
unzip ~/Downloads/nota-logo_icons.zip "nota-logo_icons/favicon.ico" -d /tmp/nota-extract/
cp /tmp/nota-extract/nota-logo_icons/favicon.ico static/
```

- [ ] **Step 2: Create manifest.webmanifest**

```json
{
  "name": "Nota",
  "short_name": "Nota",
  "description": "Markdown editor with DOCX import and live preview",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#7c3aed",
  "icons": [
    { "src": "/icons/icon_48x48.png", "sizes": "48x48", "type": "image/png" },
    { "src": "/icons/icon_72x72.png", "sizes": "72x72", "type": "image/png" },
    { "src": "/icons/icon_96x96.png", "sizes": "96x96", "type": "image/png" },
    { "src": "/icons/icon_144x144.png", "sizes": "144x144", "type": "image/png" },
    { "src": "/icons/icon_192x192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon_512x512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable" },
    { "src": "/icons/icon_48x48.webp", "sizes": "48x48", "type": "image/webp" },
    { "src": "/icons/icon_192x192.webp", "sizes": "192x192", "type": "image/webp" },
    { "src": "/icons/icon_512x512.webp", "sizes": "512x512", "type": "image/webp" }
  ]
}
```

- [ ] **Step 3: Add PWA plugin to vite.config.ts**

```typescript
// vite.config.ts
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    sveltekit(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: false, // using our own static manifest
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,webp,svg,woff2}'],
        navigateFallback: '/',
      },
    }),
  ],
  test: {
    include: ['tests/**/*.{test,spec}.{ts,svelte.ts}'],
    environment: 'jsdom',
    globals: true,
    setupFiles: ['tests/setup.ts'],
  },
});
```

- [ ] **Step 4: Add manifest link and meta tags to app.html**

```html
<!-- src/app.html -->
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <link rel="icon" href="%sveltekit.assets%/favicon.ico" />
    <link rel="manifest" href="/manifest.webmanifest" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#7c3aed" />
    <meta name="description" content="Markdown editor with DOCX import and live preview" />
    <title>Nota</title>
    %sveltekit.head%
  </head>
  <body data-sveltekit-preload-data="hover">
    <div style="display: contents">%sveltekit.body%</div>
  </body>
</html>
```

- [ ] **Step 5: Verify PWA in browser**

```bash
npm run build && npm run preview
```

Open http://localhost:4173. In Chrome DevTools → Application → Manifest — verify Nota name, icons, and theme color appear. In Application → Service Workers — verify SW is registered.

- [ ] **Step 6: Commit**

```bash
git add static/ src/app.html vite.config.ts
git commit -m "feat: PWA manifest and icons"
```

---

## Task 13: Cloudflare Pages deploy

**Files:**
- Modify: `svelte.config.js`
- Create: `.github/workflows/deploy.yml` (optional — CF Pages can auto-deploy from GitHub)

- [ ] **Step 1: Switch adapter to cloudflare**

```javascript
// svelte.config.js
import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter(),
  },
};

export default config;
```

- [ ] **Step 2: Verify build succeeds**

```bash
npm run build
```

Expected: no errors, `.svelte-kit/cloudflare/` output directory created.

- [ ] **Step 3: Connect repo to Cloudflare Pages**

1. Go to https://dash.cloudflare.com → Workers & Pages → Create application → Pages
2. Connect to Git → select `labrat-0/nota`
3. Build settings:
   - Framework preset: SvelteKit
   - Build command: `npm run build`
   - Build output directory: `.svelte-kit/cloudflare`
4. Save and deploy

- [ ] **Step 4: Verify live deploy**

CF Pages will give you a URL like `nota-abc.pages.dev`. Open it. Verify:
- App loads
- Editor works
- PWA install prompt appears in browser address bar

- [ ] **Step 5: Commit**

```bash
git add svelte.config.js
git commit -m "feat: switch to Cloudflare Pages adapter"
git push origin main
```

---

## Self-Review

**Spec coverage:**
- ✅ SvelteKit PWA
- ✅ Three-pane collapsible layout
- ✅ CodeMirror 6 editor
- ✅ marked.js preview
- ✅ mammoth.js DOCX import
- ✅ File System Access API + fallback
- ✅ Light/dark theme
- ✅ PWA manifest + icons
- ✅ Cloudflare Pages deploy
- ✅ Word/char count in preview
- ✅ Keyboard shortcuts (⌘\ sidebar, ⌘P preview)
- ⚠️ Save file (Ctrl+S) — not in tasks above

**Gap found — add save shortcut to Task 11:**

In `+page.svelte` handleKeydown, add:
```typescript
if ((e.metaKey || e.ctrlKey) && e.key === 's') {
  e.preventDefault();
  const active = files.activeFile;
  if (!active) return;
  if (active.handle) {
    saveFile(active.handle, active.content).then(() => files.markClean(active.id));
  } else {
    saveFileAs(active.content, active.name).then((handle) => {
      if (handle) files.setHandle(active.id, handle);
    });
  }
}
```

Add `import { saveFile, saveFileAs } from '$lib/utils/fsa';` to the script block.

**Placeholder scan:** No TBDs or TODOs found.

**Type consistency:**
- `files.addFile()` accepts `Omit<FileEntry, 'id'>` ✅
- `files.setHandle()` matches Task 4 definition ✅
- `files.markClean()` matches Task 4 definition ✅
- `layout.toggleSidebar()` / `layout.togglePreview()` consistent ✅

# Nota Phase 1.5: Differentiation Features Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add three frontend-only differentiation features — Markdown templates, visual GFM table editor, and focus mode — that make Nota stand out from commodity markdown editors.

**Architecture:** All features are pure frontend (no backend). Templates load markdown content into the editor via the existing `files` state. Table editor parses/renders GFM tables and inserts text via a new `editorBus` reactive bridge into CodeMirror. Focus mode uses a new `focus` state module and a fixed bottom bar; a CSS class on `.app` hides chrome.

**Tech Stack:** SvelteKit 2, Svelte 5 runes, CodeMirror 6 (`@codemirror/state` dispatch), Vitest + jsdom

---

## Codebase Context

**Key patterns to follow:**
- Module-level `$state` in `.svelte.ts` files for shared reactive state (see `src/lib/state/theme.svelte.ts`)
- `vi.resetModules()` + dynamic import in `beforeEach` for state test isolation (see `tests/theme.test.ts`)
- Toolbar buttons: `.btn-secondary` class, added to `toolbar-right` div
- Modals: fixed-position overlays rendered inside `Toolbar.svelte`, no portal needed
- Tests live in `tests/`, imported with `$lib/` alias (configured in `vite.config.ts`)

**Files you will read before starting each task:**
- `src/lib/state/files.svelte.ts` — `files.addFile()`, `files.activeFile`
- `src/lib/components/Toolbar.svelte` — where buttons and modals are added
- `src/lib/components/Editor.svelte` — CodeMirror mount, `ignoreNextUpdate` pattern
- `src/routes/+page.svelte` — app layout, keyboard shortcuts

---

## File Map

```
src/lib/
  templates/
    index.ts                     # Template data: id, name, content strings
  components/
    TemplateModal.svelte          # Modal grid of templates, onClose + onSelect
    TableEditor.svelte            # Modal grid editor, produces GFM table string
    FocusBar.svelte               # Fixed bottom bar shown in focus mode
    Toolbar.svelte                # MODIFY: add Templates + Table + Focus buttons + modals
    Editor.svelte                 # MODIFY: add editorBus $effect
  state/
    editor-bus.svelte.ts          # pending insert text bridge for CodeMirror
    focus.svelte.ts               # active, wordGoal; enter(), exit(), setGoal()
  utils/
    table.ts                      # parseGfmTable(), renderGfmTable()
src/routes/
  +page.svelte                    # MODIFY: focus-mode class, F11 shortcut, FocusBar
tests/
  templates.test.ts
  table.test.ts
  editor-bus.test.ts
  focus.test.ts
```

---

## Task 1: Template data module

**Files:**
- Create: `src/lib/templates/index.ts`
- Create: `tests/templates.test.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// tests/templates.test.ts
import { describe, it, expect } from 'vitest';
import { templates } from '$lib/templates/index';

describe('templates', () => {
  it('exports array of 5 templates', () => {
    expect(templates).toHaveLength(5);
  });

  it('each template has id, name, content', () => {
    for (const t of templates) {
      expect(typeof t.id).toBe('string');
      expect(typeof t.name).toBe('string');
      expect(typeof t.content).toBe('string');
      expect(t.content.length).toBeGreaterThan(0);
    }
  });

  it('ids are unique', () => {
    const ids = templates.map(t => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has readme, blog, spec, resume, meeting templates', () => {
    const ids = templates.map(t => t.id);
    expect(ids).toContain('readme');
    expect(ids).toContain('blog');
    expect(ids).toContain('spec');
    expect(ids).toContain('resume');
    expect(ids).toContain('meeting');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd ~/Github\ Projects/nota && npm test tests/templates.test.ts
```

Expected: FAIL — `Cannot find module '$lib/templates/index'`

- [ ] **Step 3: Create template data module**

```typescript
// src/lib/templates/index.ts
export interface Template {
  id: string;
  name: string;
  content: string;
}

export const templates: Template[] = [
  {
    id: 'readme',
    name: 'README',
    content: `# Project Name

> One-line description of what this does.

## Features

- Feature one
- Feature two
- Feature three

## Installation

\`\`\`bash
npm install project-name
\`\`\`

## Usage

\`\`\`js
import { thing } from 'project-name';

thing.doSomething();
\`\`\`

## Contributing

Pull requests welcome. Open an issue first to discuss major changes.

## License

[MIT](LICENSE)
`,
  },
  {
    id: 'blog',
    name: 'Blog Post',
    content: `# Post Title

*Published: ${new Date().toISOString().slice(0, 10)}*

## Introduction

Hook the reader here. What problem does this post address?

## Background

Context the reader needs before diving in.

## Main Point

The core idea, technique, or finding. Use subheadings as needed.

### Sub-section

Detail here.

## Conclusion

Wrap up. What should the reader take away or do next?

---

*Tagged: tag1, tag2*
`,
  },
  {
    id: 'spec',
    name: 'Technical Spec',
    content: `# Technical Specification: Feature Name

**Status:** Draft  
**Author:**  
**Date:** ${new Date().toISOString().slice(0, 10)}

---

## Overview

What are we building and why? One paragraph.

## Requirements

### Functional

- FR-1: 
- FR-2: 
- FR-3: 

### Non-Functional

- NFR-1: Performance — 
- NFR-2: Security — 

## Design

### Architecture

Describe the components and how they interact.

### Data Model

\`\`\`
TableName
  field_name  type  description
\`\`\`

### API / Interface

\`\`\`
METHOD /path
Request: { }
Response: { }
\`\`\`

## Open Questions

1. 
2. 

## Out of Scope

- 
`,
  },
  {
    id: 'resume',
    name: 'Resume',
    content: `# Your Name

email@example.com · [github.com/username](https://github.com/username) · City, Country

---

## Experience

### Job Title — Company Name
*Month Year – Present*

- Achievement that demonstrates impact
- Achievement with a metric (e.g., reduced latency by 40%)
- Technology or system you owned

### Previous Job Title — Previous Company
*Month Year – Month Year*

- Achievement
- Achievement

---

## Education

### Degree Name — University Name
*Year*

---

## Skills

**Languages:** TypeScript, Python, Go  
**Frameworks:** SvelteKit, FastAPI  
**Tools:** Docker, PostgreSQL, Git  
`,
  },
  {
    id: 'meeting',
    name: 'Meeting Notes',
    content: `# Meeting Notes

**Date:** ${new Date().toISOString().slice(0, 10)}  
**Attendees:**  
**Facilitator:**  

---

## Agenda

1. 
2. 
3. 

---

## Discussion

### Topic 1

Notes here.

### Topic 2

Notes here.

---

## Decisions

- 
- 

## Action Items

| Item | Owner | Due |
| ---- | ----- | --- |
|      |       |     |

---

## Next Meeting

**Date:**  
**Topics:**  
`,
  },
];
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npm test tests/templates.test.ts
```

Expected: 4 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib/templates/index.ts tests/templates.test.ts
git commit -m "feat: add markdown template data (readme, blog, spec, resume, meeting)"
```

---

## Task 2: TemplateModal component

**Files:**
- Create: `src/lib/components/TemplateModal.svelte`

No unit test for this component (Svelte modal UI — covered by manual testing and the template data tests above).

- [ ] **Step 1: Create TemplateModal**

```svelte
<!-- src/lib/components/TemplateModal.svelte -->
<script lang="ts">
  import { templates } from '$lib/templates/index';
  import { files } from '$lib/state/files.svelte';

  interface Props {
    onClose: () => void;
  }

  let { onClose }: Props = $props();

  function apply(content: string, name: string) {
    files.addFile({ name: name + '.md', content, handle: null, dirty: true });
    onClose();
  }
</script>

<div class="overlay" role="dialog" aria-modal="true">
  <div class="modal">
    <div class="modal-header">
      <span class="modal-title">Templates</span>
      <button class="close-btn" onclick={onClose} aria-label="Close">✕</button>
    </div>
    <div class="template-grid">
      {#each templates as tpl (tpl.id)}
        <button class="template-card" onclick={() => apply(tpl.content, tpl.name)}>
          <span class="template-icon">{templateIcon(tpl.id)}</span>
          <span class="template-name">{tpl.name}</span>
        </button>
      {/each}
    </div>
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.4);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 100;
  }

  .modal {
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 8px;
    width: 420px;
    max-width: 90vw;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.18);
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.8rem 1rem;
    border-bottom: 1px solid var(--border);
  }

  .modal-title {
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--text);
  }

  .close-btn {
    background: none;
    border: none;
    cursor: pointer;
    color: var(--text-muted);
    font-size: 0.9rem;
    padding: 0.1rem 0.3rem;
    border-radius: 3px;
  }

  .close-btn:hover { background: var(--bg-surface); }

  .template-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.6rem;
    padding: 1rem;
  }

  .template-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.4rem;
    padding: 0.8rem 0.5rem;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg);
    cursor: pointer;
    transition: background 0.12s, border-color 0.12s;
  }

  .template-card:hover {
    background: var(--accent-bg);
    border-color: var(--accent);
  }

  .template-icon { font-size: 1.4rem; }

  .template-name {
    font-size: 0.7rem;
    color: var(--text-muted);
    font-weight: 500;
  }
</style>
```

Then add the `templateIcon` helper to the script block (after the imports):

```typescript
  function templateIcon(id: string): string {
    const icons: Record<string, string> = {
      readme: '📦',
      blog: '✍️',
      spec: '📐',
      resume: '👤',
      meeting: '📋',
    };
    return icons[id] ?? '📄';
  }
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npm run build 2>&1 | grep -i error || echo "OK"
```

Expected: "OK" (no errors).

- [ ] **Step 3: Commit**

```bash
git add src/lib/components/TemplateModal.svelte
git commit -m "feat: add TemplateModal component"
```

---

## Task 3: Wire Templates button into Toolbar

**Files:**
- Modify: `src/lib/components/Toolbar.svelte`

- [ ] **Step 1: Add import and state to Toolbar script block**

In `src/lib/components/Toolbar.svelte`, add to the top of the `<script>` block:

```typescript
  import TemplateModal from '$lib/components/TemplateModal.svelte';

  let showTemplates = $state(false);
```

- [ ] **Step 2: Add Templates button to toolbar-right**

In `src/lib/components/Toolbar.svelte`, add the button and modal. The full updated `toolbar-right` div and the modal rendered just before `</header>`:

```svelte
  <div class="toolbar-right">
    <button class="btn-secondary" onclick={() => showTemplates = true}>
      Templates
    </button>
    <button class="btn-secondary" onclick={exportMd} disabled={!files.activeFile}>
      Export .md
    </button>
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

{#if showTemplates}
  <TemplateModal onClose={() => showTemplates = false} />
{/if}
```

Note: the `{#if showTemplates}` block goes AFTER `</header>`, outside the header element, as a sibling. The Svelte component renders as a fixed overlay so DOM position doesn't matter visually.

- [ ] **Step 3: Verify build**

```bash
npm run build 2>&1 | grep -i error || echo "OK"
```

Expected: "OK"

- [ ] **Step 4: Commit**

```bash
git add src/lib/components/Toolbar.svelte
git commit -m "feat: wire Templates button into Toolbar"
```

---

## Task 4: GFM table utility (parse + render)

**Files:**
- Create: `src/lib/utils/table.ts`
- Create: `tests/table.test.ts`

- [ ] **Step 1: Write the failing tests**

```typescript
// tests/table.test.ts
import { describe, it, expect } from 'vitest';
import { parseGfmTable, renderGfmTable, type TableData } from '$lib/utils/table';

const SIMPLE_TABLE = `| Name | Age |
| ---- | --- |
| Alice | 30 |
| Bob | 25 |`;

describe('parseGfmTable', () => {
  it('parses headers', () => {
    const data = parseGfmTable(SIMPLE_TABLE);
    expect(data.headers).toEqual(['Name', 'Age']);
  });

  it('parses rows', () => {
    const data = parseGfmTable(SIMPLE_TABLE);
    expect(data.rows).toEqual([['Alice', '30'], ['Bob', '25']]);
  });

  it('handles trailing whitespace in cells', () => {
    const table = `|  Name  |  Score  |\n| ------ | ------- |\n|  Alice  |  100  |`;
    const data = parseGfmTable(table);
    expect(data.headers).toEqual(['Name', 'Score']);
    expect(data.rows[0]).toEqual(['Alice', '100']);
  });
});

describe('renderGfmTable', () => {
  it('renders header row', () => {
    const data: TableData = { headers: ['A', 'B'], rows: [] };
    const out = renderGfmTable(data);
    expect(out).toContain('| A | B |');
  });

  it('renders separator row', () => {
    const data: TableData = { headers: ['A', 'B'], rows: [] };
    const out = renderGfmTable(data);
    expect(out).toContain('| --- | --- |');
  });

  it('renders data rows', () => {
    const data: TableData = { headers: ['Name', 'Age'], rows: [['Alice', '30']] };
    const out = renderGfmTable(data);
    expect(out).toContain('| Alice | 30 |');
  });

  it('round-trips parse → render → parse', () => {
    const original = parseGfmTable(SIMPLE_TABLE);
    const rendered = renderGfmTable(original);
    const reparsed = parseGfmTable(rendered);
    expect(reparsed.headers).toEqual(original.headers);
    expect(reparsed.rows).toEqual(original.rows);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test tests/table.test.ts
```

Expected: FAIL — `Cannot find module '$lib/utils/table'`

- [ ] **Step 3: Implement table utility**

```typescript
// src/lib/utils/table.ts
export interface TableData {
  headers: string[];
  rows: string[][];
}

function parseRow(line: string): string[] {
  return line.split('|').slice(1, -1).map(s => s.trim());
}

function isSeparator(line: string): boolean {
  return /^\|[\s\-:|]+\|$/.test(line.trim());
}

export function parseGfmTable(md: string): TableData {
  const lines = md.split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length < 2) return { headers: [], rows: [] };
  const headers = parseRow(lines[0]);
  const dataLines = lines.slice(2).filter(l => !isSeparator(l));
  const rows = dataLines.map(parseRow);
  return { headers, rows };
}

export function renderGfmTable(data: TableData): string {
  const { headers, rows } = data;
  const headerRow = `| ${headers.join(' | ')} |`;
  const sepRow = `| ${headers.map(() => '---').join(' | ')} |`;
  const dataRows = rows.map(row => `| ${row.join(' | ')} |`);
  return [headerRow, sepRow, ...dataRows].join('\n');
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npm test tests/table.test.ts
```

Expected: 7 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib/utils/table.ts tests/table.test.ts
git commit -m "feat: add GFM table parse/render utility"
```

---

## Task 5: Editor insert bus

**Files:**
- Create: `src/lib/state/editor-bus.svelte.ts`
- Create: `tests/editor-bus.test.ts`

- [ ] **Step 1: Write the failing tests**

```typescript
// tests/editor-bus.test.ts
import { describe, it, expect, beforeEach } from 'vitest';

describe('editorBus', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('starts with no pending text', async () => {
    const { editorBus } = await import('$lib/state/editor-bus.svelte');
    expect(editorBus.pending).toBeNull();
  });

  it('insert sets pending', async () => {
    const { editorBus } = await import('$lib/state/editor-bus.svelte');
    editorBus.insert('hello');
    expect(editorBus.pending).toBe('hello');
  });

  it('consume returns text and clears pending', async () => {
    const { editorBus } = await import('$lib/state/editor-bus.svelte');
    editorBus.insert('hello');
    const result = editorBus.consume();
    expect(result).toBe('hello');
    expect(editorBus.pending).toBeNull();
  });

  it('consume returns null when nothing pending', async () => {
    const { editorBus } = await import('$lib/state/editor-bus.svelte');
    expect(editorBus.consume()).toBeNull();
  });
});
```

Note: add `import { vi } from 'vitest';` at the top of this test file.

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test tests/editor-bus.test.ts
```

Expected: FAIL — `Cannot find module '$lib/state/editor-bus.svelte'`

- [ ] **Step 3: Create editor bus module**

```typescript
// src/lib/state/editor-bus.svelte.ts
const _state = $state<{ pending: string | null }>({ pending: null });

export const editorBus = {
  get pending() { return _state.pending; },
  insert(text: string) { _state.pending = text; },
  consume(): string | null {
    const t = _state.pending;
    _state.pending = null;
    return t;
  },
};
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npm test tests/editor-bus.test.ts
```

Expected: 4 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib/state/editor-bus.svelte.ts tests/editor-bus.test.ts
git commit -m "feat: add editor insert bus for programmatic CodeMirror insertion"
```

---

## Task 6: Wire editor bus into Editor.svelte

**Files:**
- Modify: `src/lib/components/Editor.svelte`

- [ ] **Step 1: Add editorBus import to Editor.svelte**

In `src/lib/components/Editor.svelte`, add to the imports at the top of the `<script>` block:

```typescript
  import { editorBus } from '$lib/state/editor-bus.svelte';
```

- [ ] **Step 2: Add insert effect after the existing content-sync effect**

Add this `$effect` block after the existing `$effect` that syncs external content (after line ~59 in the current file):

```typescript
  // Insert text at cursor when editorBus has pending content
  $effect(() => {
    const text = editorBus.pending;
    if (text !== null && view) {
      editorBus.consume();
      const { from, to } = view.state.selection.main;
      view.dispatch({
        changes: { from, to, insert: text },
        selection: { anchor: from + text.length },
      });
    }
  });
```

- [ ] **Step 3: Verify build**

```bash
npm run build 2>&1 | grep -i error || echo "OK"
```

Expected: "OK"

- [ ] **Step 4: Commit**

```bash
git add src/lib/components/Editor.svelte
git commit -m "feat: wire editorBus into CodeMirror for programmatic text insertion"
```

---

## Task 7: TableEditor modal component

**Files:**
- Create: `src/lib/components/TableEditor.svelte`

- [ ] **Step 1: Create TableEditor component**

```svelte
<!-- src/lib/components/TableEditor.svelte -->
<script lang="ts">
  import { renderGfmTable, type TableData } from '$lib/utils/table';
  import { editorBus } from '$lib/state/editor-bus.svelte';

  interface Props {
    onClose: () => void;
  }

  let { onClose }: Props = $props();

  let data: TableData = $state({
    headers: ['Column 1', 'Column 2', 'Column 3'],
    rows: [
      ['', '', ''],
      ['', '', ''],
    ],
  });

  function addColumn() {
    data.headers = [...data.headers, `Column ${data.headers.length + 1}`];
    data.rows = data.rows.map(row => [...row, '']);
  }

  function removeColumn() {
    if (data.headers.length <= 1) return;
    data.headers = data.headers.slice(0, -1);
    data.rows = data.rows.map(row => row.slice(0, -1));
  }

  function addRow() {
    data.rows = [...data.rows, Array(data.headers.length).fill('')];
  }

  function removeRow() {
    if (data.rows.length === 0) return;
    data.rows = data.rows.slice(0, -1);
  }

  function insert() {
    editorBus.insert('\n' + renderGfmTable(data) + '\n');
    onClose();
  }

  function updateHeader(i: number, value: string) {
    data.headers = data.headers.map((h, idx) => idx === i ? value : h);
  }

  function updateCell(row: number, col: number, value: string) {
    data.rows = data.rows.map((r, ri) =>
      ri === row ? r.map((c, ci) => ci === col ? value : c) : r
    );
  }
</script>

<div class="overlay" role="dialog" aria-modal="true">
  <div class="modal">
    <div class="modal-header">
      <span class="modal-title">Insert Table</span>
      <button class="close-btn" onclick={onClose} aria-label="Close">✕</button>
    </div>

    <div class="table-wrap">
      <table class="editor-table">
        <thead>
          <tr>
            {#each data.headers as header, i}
              <th>
                <input
                  class="cell-input header-input"
                  value={header}
                  oninput={(e) => updateHeader(i, (e.target as HTMLInputElement).value)}
                />
              </th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each data.rows as row, ri}
            <tr>
              {#each row as cell, ci}
                <td>
                  <input
                    class="cell-input"
                    value={cell}
                    oninput={(e) => updateCell(ri, ci, (e.target as HTMLInputElement).value)}
                  />
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <div class="controls">
      <div class="control-group">
        <span class="control-label">Columns</span>
        <button class="ctrl-btn" onclick={removeColumn} disabled={data.headers.length <= 1}>−</button>
        <span class="ctrl-count">{data.headers.length}</span>
        <button class="ctrl-btn" onclick={addColumn} disabled={data.headers.length >= 8}>+</button>
      </div>
      <div class="control-group">
        <span class="control-label">Rows</span>
        <button class="ctrl-btn" onclick={removeRow} disabled={data.rows.length === 0}>−</button>
        <span class="ctrl-count">{data.rows.length}</span>
        <button class="ctrl-btn" onclick={addRow} disabled={data.rows.length >= 20}>+</button>
      </div>
      <button class="insert-btn" onclick={insert}>Insert Table</button>
    </div>
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.4);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 100;
  }

  .modal {
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 8px;
    width: 560px;
    max-width: 95vw;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.18);
    display: flex;
    flex-direction: column;
    max-height: 80vh;
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.8rem 1rem;
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }

  .modal-title {
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--text);
  }

  .close-btn {
    background: none;
    border: none;
    cursor: pointer;
    color: var(--text-muted);
    font-size: 0.9rem;
    padding: 0.1rem 0.3rem;
    border-radius: 3px;
  }

  .close-btn:hover { background: var(--bg-surface); }

  .table-wrap {
    flex: 1;
    overflow: auto;
    padding: 1rem;
  }

  .editor-table {
    border-collapse: collapse;
    width: 100%;
  }

  .editor-table th, .editor-table td {
    border: 1px solid var(--border);
    padding: 0;
  }

  .editor-table thead th {
    background: var(--bg-surface);
  }

  .cell-input {
    width: 100%;
    border: none;
    outline: none;
    background: transparent;
    font-size: 0.75rem;
    color: var(--text);
    padding: 0.3rem 0.4rem;
    font-family: inherit;
  }

  .header-input {
    font-weight: 600;
    color: var(--accent);
  }

  .controls {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 0.7rem 1rem;
    border-top: 1px solid var(--border);
    flex-shrink: 0;
  }

  .control-group {
    display: flex;
    align-items: center;
    gap: 0.3rem;
  }

  .control-label {
    font-size: 0.68rem;
    color: var(--text-muted);
    margin-right: 0.2rem;
  }

  .ctrl-btn {
    width: 20px;
    height: 20px;
    border: 1px solid var(--border);
    border-radius: 3px;
    background: var(--bg);
    color: var(--text);
    cursor: pointer;
    font-size: 0.85rem;
    line-height: 1;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .ctrl-btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .ctrl-btn:not(:disabled):hover { background: var(--bg-surface); }

  .ctrl-count {
    font-size: 0.72rem;
    color: var(--text);
    min-width: 1.2rem;
    text-align: center;
  }

  .insert-btn {
    margin-left: auto;
    padding: 0.3rem 0.8rem;
    background: var(--accent);
    color: #fff;
    border: none;
    border-radius: 4px;
    font-size: 0.75rem;
    cursor: pointer;
    font-weight: 500;
  }

  .insert-btn:hover { opacity: 0.9; }
</style>
```

- [ ] **Step 2: Verify build**

```bash
npm run build 2>&1 | grep -i error || echo "OK"
```

Expected: "OK"

- [ ] **Step 3: Commit**

```bash
git add src/lib/components/TableEditor.svelte
git commit -m "feat: add visual GFM table editor modal"
```

---

## Task 8: Wire Table button into Toolbar

**Files:**
- Modify: `src/lib/components/Toolbar.svelte`

- [ ] **Step 1: Add TableEditor import and state to Toolbar script block**

Add to the imports in the script block:

```typescript
  import TableEditor from '$lib/components/TableEditor.svelte';

  let showTableEditor = $state(false);
```

- [ ] **Step 2: Add Insert Table button to toolbar-right**

Update the toolbar-right div to include the new button (add after Templates button):

```svelte
  <div class="toolbar-right">
    <button class="btn-secondary" onclick={() => showTemplates = true}>
      Templates
    </button>
    <button class="btn-secondary" onclick={() => showTableEditor = true} disabled={!files.activeFile}>
      Insert Table
    </button>
    <button class="btn-secondary" onclick={exportMd} disabled={!files.activeFile}>
      Export .md
    </button>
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

{#if showTemplates}
  <TemplateModal onClose={() => showTemplates = false} />
{/if}

{#if showTableEditor}
  <TableEditor onClose={() => showTableEditor = false} />
{/if}
```

- [ ] **Step 3: Verify build and run all tests**

```bash
npm run build 2>&1 | grep -i error || echo "build OK"
npm test
```

Expected: build OK, all existing tests + new tests pass.

- [ ] **Step 4: Commit**

```bash
git add src/lib/components/Toolbar.svelte
git commit -m "feat: wire Insert Table button into Toolbar"
```

---

## Task 9: Focus mode state

**Files:**
- Create: `src/lib/state/focus.svelte.ts`
- Create: `tests/focus.test.ts`

- [ ] **Step 1: Write the failing tests**

```typescript
// tests/focus.test.ts
import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('focus state', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('starts inactive with no word goal', async () => {
    const { focus } = await import('$lib/state/focus.svelte');
    expect(focus.active).toBe(false);
    expect(focus.wordGoal).toBe(0);
  });

  it('enter() activates focus mode', async () => {
    const { focus } = await import('$lib/state/focus.svelte');
    focus.enter();
    expect(focus.active).toBe(true);
  });

  it('exit() deactivates focus mode', async () => {
    const { focus } = await import('$lib/state/focus.svelte');
    focus.enter();
    focus.exit();
    expect(focus.active).toBe(false);
  });

  it('setGoal() updates wordGoal', async () => {
    const { focus } = await import('$lib/state/focus.svelte');
    focus.setGoal(500);
    expect(focus.wordGoal).toBe(500);
  });

  it('setGoal(0) clears goal', async () => {
    const { focus } = await import('$lib/state/focus.svelte');
    focus.setGoal(500);
    focus.setGoal(0);
    expect(focus.wordGoal).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test tests/focus.test.ts
```

Expected: FAIL — `Cannot find module '$lib/state/focus.svelte'`

- [ ] **Step 3: Create focus state module**

```typescript
// src/lib/state/focus.svelte.ts
const _focus = $state({ active: false, wordGoal: 0 });

export const focus = {
  get active() { return _focus.active; },
  get wordGoal() { return _focus.wordGoal; },
  enter() { _focus.active = true; },
  exit() { _focus.active = false; },
  setGoal(n: number) { _focus.wordGoal = n; },
};
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npm test tests/focus.test.ts
```

Expected: 5 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib/state/focus.svelte.ts tests/focus.test.ts
git commit -m "feat: add focus mode state module"
```

---

## Task 10: Focus mode UI — FocusBar + page integration

**Files:**
- Create: `src/lib/components/FocusBar.svelte`
- Modify: `src/routes/+page.svelte`
- Modify: `src/lib/components/Toolbar.svelte`

- [ ] **Step 1: Create FocusBar component**

```svelte
<!-- src/lib/components/FocusBar.svelte -->
<script lang="ts">
  import { focus } from '$lib/state/focus.svelte';
  import { files } from '$lib/state/files.svelte';

  let goalInput = $state('');
  let showGoalInput = $state(false);

  const wordCount = $derived(() => {
    const content = files.activeFile?.content ?? '';
    return content.trim() ? content.trim().split(/\s+/).length : 0;
  });

  const progress = $derived(() => {
    if (!focus.wordGoal) return null;
    const pct = Math.min(100, Math.round((wordCount() / focus.wordGoal) * 100));
    return { pct, done: wordCount() >= focus.wordGoal };
  });

  function submitGoal() {
    const n = parseInt(goalInput, 10);
    focus.setGoal(isNaN(n) || n <= 0 ? 0 : n);
    showGoalInput = false;
    goalInput = '';
  }
</script>

<div class="focus-bar">
  <div class="focus-stats">
    <span class="word-count">{wordCount()} words</span>
    {#if progress()}
      <span class="goal-progress" class:done={progress()!.done}>
        / {focus.wordGoal} ({progress()!.pct}%)
      </span>
      {#if progress()!.pct > 0}
        <div class="progress-track">
          <div class="progress-fill" style="width:{progress()!.pct}%"></div>
        </div>
      {/if}
    {/if}
    {#if showGoalInput}
      <input
        class="goal-input"
        type="number"
        min="1"
        placeholder="word goal"
        bind:value={goalInput}
        onkeydown={(e) => { if (e.key === 'Enter') submitGoal(); if (e.key === 'Escape') showGoalInput = false; }}
        onblur={submitGoal}
      />
    {:else}
      <button class="goal-btn" onclick={() => showGoalInput = true}>
        {focus.wordGoal ? 'Edit goal' : 'Set goal'}
      </button>
    {/if}
  </div>

  <button class="exit-btn" onclick={focus.exit}>
    ⊠ Exit Focus
  </button>
</div>

<style>
  .focus-bar {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    height: 32px;
    background: var(--bg-surface);
    border-top: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 1rem;
    z-index: 50;
    font-size: 0.7rem;
  }

  .focus-stats {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }

  .word-count { color: var(--text-muted); }

  .goal-progress { color: var(--text-muted); }
  .goal-progress.done { color: var(--accent); font-weight: 600; }

  .progress-track {
    width: 80px;
    height: 4px;
    background: var(--border);
    border-radius: 2px;
    overflow: hidden;
  }

  .progress-fill {
    height: 100%;
    background: var(--accent);
    border-radius: 2px;
    transition: width 0.2s;
  }

  .goal-btn {
    font-size: 0.65rem;
    color: var(--text-faint);
    background: none;
    border: none;
    cursor: pointer;
    padding: 0;
    text-decoration: underline;
  }

  .goal-btn:hover { color: var(--text-muted); }

  .goal-input {
    width: 80px;
    font-size: 0.68rem;
    border: 1px solid var(--accent);
    border-radius: 3px;
    background: var(--bg);
    color: var(--text);
    padding: 0.1rem 0.3rem;
    outline: none;
  }

  .exit-btn {
    font-size: 0.7rem;
    background: none;
    border: 1px solid var(--border);
    border-radius: 4px;
    color: var(--text-muted);
    cursor: pointer;
    padding: 0.15rem 0.5rem;
  }

  .exit-btn:hover { background: var(--bg); color: var(--text); }
</style>
```

- [ ] **Step 2: Update +page.svelte to wire focus mode**

Replace the entire `+page.svelte` with this:

```svelte
<!-- src/routes/+page.svelte -->
<script lang="ts">
  import Toolbar from '$lib/components/Toolbar.svelte';
  import Pane from '$lib/components/Pane.svelte';
  import Sidebar from '$lib/components/Sidebar.svelte';
  import Editor from '$lib/components/Editor.svelte';
  import Preview from '$lib/components/Preview.svelte';
  import FocusBar from '$lib/components/FocusBar.svelte';
  import { layout } from '$lib/state/layout.svelte';
  import { focus } from '$lib/state/focus.svelte';
  import { files } from '$lib/state/files.svelte';
  import { saveFile, saveFileAs } from '$lib/utils/fsa';

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && focus.active) {
      focus.exit();
      return;
    }
    if (e.key === 'F11') {
      e.preventDefault();
      focus.active ? focus.exit() : focus.enter();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
      e.preventDefault();
      layout.toggleSidebar();
    }
    if ((e.metaKey || e.ctrlKey) && e.key === 'p') {
      e.preventDefault();
      layout.togglePreview();
    }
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
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="app" class:focus-mode={focus.active}>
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

  .editor-pane {
    flex: 1;
    overflow: hidden;
    min-width: 0;
  }

  /* Focus mode: hide toolbar and sidebar/preview panes */
  .app.focus-mode :global(header.toolbar) {
    display: none;
  }

  .app.focus-mode :global(.pane) {
    display: none;
  }

  .app.focus-mode .editor-pane {
    padding-bottom: 32px; /* leave room for FocusBar */
  }
</style>
```

- [ ] **Step 3: Add Focus button to Toolbar**

In `src/lib/components/Toolbar.svelte`, add the focus import and button:

Add import to script block:
```typescript
  import { focus } from '$lib/state/focus.svelte';
```

Add button as the last button before the dark mode toggle in `toolbar-right`:
```svelte
    <button class="btn-icon focus-btn" onclick={focus.enter} title="Focus mode (F11)" aria-label="Enter focus mode">
      ⊙
    </button>
```

Add CSS for the new button (inside `<style>`):
```css
  .focus-btn {
    font-size: 1rem;
  }
```

- [ ] **Step 4: Verify build and all tests pass**

```bash
npm run build 2>&1 | grep -i error || echo "build OK"
npm test
```

Expected: build OK, all tests pass (should be 27+ tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/components/FocusBar.svelte src/routes/+page.svelte src/lib/components/Toolbar.svelte
git commit -m "feat: focus mode with word count goal, progress bar, F11/Escape shortcuts"
git push origin main
```

---

## Self-Review

**Spec coverage:**
- ✅ Markdown templates — 5 templates (README, blog, spec, resume, meeting), modal picker, creates new file
- ✅ Visual table editor — grid UI, add/remove rows+cols, inserts GFM at cursor
- ✅ Focus mode — hides chrome, F11 + Escape shortcuts, word count goal + progress bar, exit button

**Placeholder scan:** No TBDs or TODOs. All code complete.

**Type consistency:**
- `TableData.headers: string[]`, `TableData.rows: string[][]` — consistent across `table.ts`, `TableEditor.svelte`
- `editorBus.insert(text: string)` — called in `TableEditor.svelte` with string, defined in `editor-bus.svelte.ts` ✅
- `focus.enter()`, `focus.exit()`, `focus.setGoal(n)` — consistent across `focus.svelte.ts`, `FocusBar.svelte`, `+page.svelte`, `Toolbar.svelte` ✅
- `files.addFile({ name, content, handle, dirty })` — used same shape in `TemplateModal.svelte` as defined in `files.svelte.ts` ✅
- `Template.id`, `Template.name`, `Template.content` — consistent between `index.ts` and `TemplateModal.svelte` ✅

**Gap check:** `Pane.svelte` uses class `pane` on its root element — verify this before Task 10. Read `src/lib/components/Pane.svelte` to confirm the root element has `class="pane"`. If not, adjust the CSS selector in `+page.svelte` accordingly.

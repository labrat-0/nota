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

  // Grid size picker (columns × body rows), Google-Docs style.
  const GRID_MAX = 8;
  let hoverCols = $state(0);
  let hoverRows = $state(0);

  // Resize the table to cols × rows, preserving any content already entered.
  function setGrid(cols: number, rows: number) {
    data.headers = Array.from({ length: cols }, (_, i) => data.headers[i] ?? `Column ${i + 1}`);
    data.rows = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => data.rows[r]?.[c] ?? '')
    );
  }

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

    <div class="grid-picker">
      <div class="grid-hint">
        {#if hoverCols > 0}{hoverCols} × {hoverRows}{:else}Pick a size{/if}
      </div>
      <div
        class="grid"
        role="grid"
        tabindex="-1"
        onmouseleave={() => { hoverCols = 0; hoverRows = 0; }}
      >
        {#each Array(GRID_MAX) as _, r}
          <div class="grid-row">
            {#each Array(GRID_MAX) as _, c}
              <button
                class="grid-cell"
                class:on={c < hoverCols && r < hoverRows}
                onmouseenter={() => { hoverCols = c + 1; hoverRows = r + 1; }}
                onclick={() => setGrid(c + 1, r + 1)}
                aria-label="{c + 1} columns by {r + 1} rows"
              ></button>
            {/each}
          </div>
        {/each}
      </div>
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

  .grid-picker {
    padding: 0.8rem 1rem 0.4rem;
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }

  .grid-hint {
    font-size: 0.7rem;
    color: var(--text-muted);
    margin-bottom: 0.4rem;
    height: 1rem;
  }

  .grid {
    display: inline-flex;
    flex-direction: column;
    gap: 3px;
  }

  .grid-row {
    display: flex;
    gap: 3px;
  }

  .grid-cell {
    width: 18px;
    height: 18px;
    border: 1px solid var(--border);
    border-radius: 2px;
    background: var(--bg-surface);
    cursor: pointer;
    padding: 0;
  }

  .grid-cell.on {
    background: var(--accent);
    border-color: var(--accent);
  }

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
    color: var(--accent-fg);
    border: none;
    border-radius: 4px;
    font-size: 0.75rem;
    cursor: pointer;
    font-weight: 500;
  }

  .insert-btn:hover { opacity: 0.9; }
</style>

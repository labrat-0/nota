<!-- src/lib/components/Sidebar.svelte -->
<script lang="ts">
  import { files } from '$lib/state/files.svelte';
  import { openFile } from '$lib/utils/fsa';

  let renamingId: string | null = $state(null);
  let renameValue = $state('');

  function startRename(id: string, name: string) {
    renamingId = id;
    renameValue = name;
  }

  function commitRename() {
    if (renamingId && renameValue.trim()) {
      files.renameFile(renamingId, renameValue.trim());
    }
    renamingId = null;
  }

  function handleRenameKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') { e.preventDefault(); commitRename(); }
    if (e.key === 'Escape') renamingId = null;
  }

  function focusAndSelect(node: HTMLInputElement) {
    node.focus();
    node.select();
  }

  async function handleOpen() {
    const result = await openFile();
    if (!result) return;
    files.addFile({ name: result.name, content: result.content, handle: result.handle, dirty: false });
  }
</script>

<div class="sidebar">
  <div class="file-list">
    {#each files.list as file (file.id)}
      {#if renamingId === file.id}
        <div class="file-item active">
          <span class="file-icon">📄</span>
          <input
            class="rename-input"
            bind:value={renameValue}
            onblur={commitRename}
            onkeydown={handleRenameKeydown}
            use:focusAndSelect
          />
        </div>
      {:else}
        <button
          class="file-item"
          class:active={file.id === files.activeId}
          onclick={() => files.setActive(file.id)}
          ondblclick={() => startRename(file.id, file.name)}
          title="Double-click to rename"
        >
          <span class="file-icon">📄</span>
          <span class="file-name">{file.name}</span>
          {#if file.dirty}<span class="dirty-dot">•</span>{/if}
        </button>
      {/if}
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
    padding: 0.3rem 0.5rem;
    border: none;
    border-radius: 4px;
    background: none;
    cursor: pointer;
    color: var(--text-muted);
    font-size: 0.75rem;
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

  .rename-input {
    flex: 1;
    font-size: 0.72rem;
    font-family: inherit;
    color: var(--accent);
    background: transparent;
    border: none;
    border-bottom: 1px solid var(--accent);
    outline: none;
    padding: 0;
    min-width: 0;
  }

  .sidebar-actions {
    display: flex;
    gap: 0.4rem;
    padding: 0.5rem;
    border-top: 1px solid var(--border-subtle);
  }

  .action-btn {
    flex: 1;
    font-size: 0.7rem;
    font-weight: 500;
    padding: 0.25rem 0;
    border: 1px solid var(--border);
    border-radius: 4px;
    background: var(--bg-surface);
    color: var(--text);
    cursor: pointer;
    transition: background 0.12s, border-color 0.12s;
  }

  .action-btn:hover {
    background: var(--accent-bg);
    border-color: var(--accent);
    color: var(--accent);
  }
</style>

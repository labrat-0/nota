<!-- src/lib/components/Sidebar.svelte -->
<script lang="ts">
  import { files } from '$lib/state/files.svelte';
  import { openFile } from '$lib/utils/fsa';
  import { deleteNote, DeleteError } from '$lib/utils/delete';

  let renamingId: string | null = $state(null);
  let renameValue = $state('');
  let deleteError: string | null = $state(null);
  let deletingId: string | null = $state(null);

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

  async function handleDelete(id: string, filename: string) {
    deletingId = id;
    deleteError = null;
    try {
      await deleteNote(id, filename);
    } catch (err) {
      if (err instanceof DeleteError) {
        deleteError = err.message;
      } else {
        deleteError = 'Unknown error during delete';
      }
    } finally {
      deletingId = null;
    }
  }

  function dismissError() {
    deleteError = null;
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
        <div class="file-item-wrapper" class:deleting={deletingId === file.id}>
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
          <button
            class="file-delete"
            onclick={() => handleDelete(file.id, file.name)}
            disabled={deletingId === file.id}
            title="Delete file"
            aria-label="Delete {file.name}"
          >
            {#if deletingId === file.id}⏳{:else}✕{/if}
          </button>
        </div>
      {/if}
    {/each}
  </div>

  {#if deleteError}
    <div class="delete-error">
      <span class="error-text">{deleteError}</span>
      <button class="error-dismiss" onclick={dismissError}>✕</button>
    </div>
  {/if}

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

  .file-item-wrapper {
    display: flex;
    align-items: center;
    gap: 0.2rem;
    margin-bottom: 0.1rem;
  }

  .file-item-wrapper.deleting .file-delete {
    opacity: 0.5;
  }

  .file-item {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    flex: 1;
    min-width: 0;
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

  .file-name {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .dirty-dot { color: var(--accent); font-weight: bold; }

  .file-delete {
    display: none;
    flex-shrink: 0;
    padding: 0.2rem 0.4rem;
    margin-right: 0.2rem;
    border: none;
    border-radius: 3px;
    background: transparent;
    color: var(--text-muted);
    cursor: pointer;
    font-size: 0.7rem;
    transition: color 0.12s, background 0.12s;
  }

  .file-item-wrapper:hover .file-delete {
    display: inline-block;
  }

  .file-delete:hover {
    color: #ff5555;
    background: rgba(255, 85, 85, 0.1);
  }

  .file-delete:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  /* Show delete button on touch/mobile */
  @media (hover: none) and (pointer: coarse) {
    .file-delete {
      display: inline-block;
    }
  }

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

  .delete-error {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem;
    margin: 0 0.4rem 0.4rem 0.4rem;
    background: rgba(255, 85, 85, 0.1);
    border: 1px solid #ff5555;
    border-radius: 4px;
    font-size: 0.7rem;
    color: #ff5555;
  }

  .error-text {
    flex: 1;
  }

  .error-dismiss {
    padding: 0;
    width: 1rem;
    height: 1rem;
    border: none;
    background: transparent;
    color: #ff5555;
    cursor: pointer;
    font-size: 0.7rem;
    transition: opacity 0.12s;
  }

  .error-dismiss:hover {
    opacity: 0.7;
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

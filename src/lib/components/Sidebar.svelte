<!-- src/lib/components/Sidebar.svelte -->
<script lang="ts">
  import { files, type FileEntry } from '$lib/state/files.svelte';
  import { layout } from '$lib/state/layout.svelte';
  import { auth, type CloudProvider } from '$lib/state/auth.svelte';
  import { openFile } from '$lib/utils/fsa';
  import { deleteNote, DeleteError } from '$lib/utils/delete';
  import { syncAndReplace, SyncError } from '$lib/utils/sync';
  import {
    uploadFile, unlink, beginLink, CloudError,
    CLOUD_PROVIDERS, PROVIDER_LABELS, PROVIDER_ICONS,
  } from '$lib/utils/cloud';
  import CloudPicker from '$lib/components/CloudPicker.svelte';

  let renamingId: string | null = $state(null);
  let renameValue = $state('');
  let renamingFolderId: string | null = $state(null);
  let folderRenameValue = $state('');
  let collapsedFolders = $state<Set<string>>(new Set());
  let draggedId: string | null = $state(null);
  let dragOverTarget = $state<string | null>(null); // folder id, or '__unfiled__'
  let deleteError: string | null = $state(null);
  let deletingId: string | null = $state(null);
  let sessionSaved = $state(false);
  let sessionSavedTimer: ReturnType<typeof setTimeout> | undefined;

  type SyncState = 'idle' | 'syncing' | 'success' | 'error';
  let ghSync = $state<SyncState>('idle');
  let ghErr = $state<string | null>(null);

  // Per-provider save/import busy + error state.
  let busyProvider = $state<CloudProvider | 'github' | null>(null);
  let cloudErr = $state<{ provider: CloudProvider; message: string } | null>(null);
  let importProvider = $state<CloudProvider | null>(null);

  function startRename(id: string, name: string) { renamingId = id; renameValue = name; }
  function commitRename() {
    if (renamingId && renameValue.trim()) files.renameFile(renamingId, renameValue.trim());
    renamingId = null;
  }
  function handleRenameKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') { e.preventDefault(); commitRename(); }
    if (e.key === 'Escape') renamingId = null;
  }
  function focusAndSelect(node: HTMLInputElement) { node.focus(); node.select(); }

  function startFolderRename(id: string, name: string) { renamingFolderId = id; folderRenameValue = name; }
  function commitFolderRename() {
    if (renamingFolderId && folderRenameValue.trim()) files.renameFolder(renamingFolderId, folderRenameValue.trim());
    renamingFolderId = null;
  }
  function handleFolderRenameKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') { e.preventDefault(); commitFolderRename(); }
    if (e.key === 'Escape') renamingFolderId = null;
  }

  function newFolder() {
    const id = files.newFolder();
    startFolderRename(id, 'New Folder');
  }

  function removeFolder(id: string, name: string) {
    if (!confirm(`Delete folder "${name}"? Files inside move to Unfiled.`)) return;
    files.deleteFolder(id);
  }

  function toggleFolderCollapse(id: string) {
    const next = new Set(collapsedFolders);
    if (next.has(id)) next.delete(id); else next.add(id);
    collapsedFolders = next;
  }

  function onDragStart(id: string) { draggedId = id; }
  function onDragEnd() { draggedId = null; dragOverTarget = null; }
  function onDrop(folderId: string | null) {
    if (draggedId) files.moveToFolder(draggedId, folderId);
    draggedId = null;
    dragOverTarget = null;
  }

  async function handleOpen() {
    const result = await openFile();
    if (!result) return;
    files.addFile({ name: result.name, content: result.content, handle: result.handle, dirty: false });
  }

  async function handleDelete(id: string, filename: string) {
    deletingId = id; deleteError = null;
    try {
      await deleteNote(id, filename);
    } catch (err) {
      deleteError = err instanceof DeleteError ? err.message : 'Unknown error during delete';
    } finally {
      deletingId = null;
    }
  }
  function dismissError() { deleteError = null; }

  function saveSession() {
    files.saveSession();
    sessionSaved = true;
    clearTimeout(sessionSavedTimer);
    sessionSavedTimer = setTimeout(() => { sessionSaved = false; }, 2000);
  }

  function deleteActiveDoc() {
    const active = files.activeFile;
    if (!active) return;
    if (active.dirty) {
      const ok = confirm(`"${active.name}" has unsaved changes. Delete anyway?`);
      if (!ok) return;
    }
    files.deleteActive();
  }

  async function runGithubSync() {
    if (ghSync === 'syncing') return;
    ghSync = 'syncing'; ghErr = null;
    try {
      await syncAndReplace();
      ghSync = 'success';
      setTimeout(() => { ghSync = 'idle'; }, 1800);
    } catch (err) {
      ghSync = 'error';
      ghErr = err instanceof SyncError ? err.message : 'Sync failed';
    }
  }

  async function saveToCloud(provider: CloudProvider) {
    const active = files.activeFile;
    if (!active) return;
    if (busyProvider) return;
    busyProvider = provider;
    cloudErr = null;
    try {
      const opts: { repo?: string; branch?: string } = {};
      if (provider === 'bitbucket') {
        const repo = prompt('Bitbucket repo (workspace/repo):');
        if (!repo) { busyProvider = null; return; }
        opts.repo = repo;
      }
      await uploadFile(provider, active.name, active.content, opts);
    } catch (err) {
      cloudErr = { provider, message: err instanceof CloudError ? err.message : 'Save failed' };
    } finally {
      busyProvider = null;
    }
  }

  async function linkProvider(provider: CloudProvider) {
    cloudErr = null;
    try {
      const url = await beginLink(provider);
      window.location.href = url;
    } catch (err) {
      cloudErr = { provider, message: err instanceof CloudError ? err.message : 'Could not start link flow' };
    }
  }

  async function disconnect(provider: CloudProvider) {
    if (!confirm(`Disconnect ${PROVIDER_LABELS[provider]}?`)) return;
    try {
      await unlink(provider);
      // Optimistic local update; /me re-fetch on next init would also clear it.
      if (auth.user) auth.user.connected[provider] = false;
    } catch (err) {
      cloudErr = { provider, message: err instanceof CloudError ? err.message : 'Disconnect failed' };
    }
  }

  const isLinked = (p: CloudProvider) => !!auth.user?.connected?.[p];
  const githubLinked = $derived(!!auth.user);
  const githubCanSync = $derived(!!auth.user?.has_repo_scope);
</script>

<div class="sidebar">
  <div class="sidebar-scroll">
    <!-- SERVICES -->
    <section class="sb-section">
      <button class="sb-header" onclick={() => layout.toggleSection('services')} aria-expanded={layout.sectionOpen.services}>
        <span class="sb-arrow" class:open={layout.sectionOpen.services}>▸</span>
        <span class="sb-label">Services</span>
      </button>
      {#if layout.sectionOpen.services}
        <div class="sb-rows">
          <div class="sb-row">
            <span class="sb-row-icon">⎇</span>
            <span class="sb-row-name">GitHub</span>
            {#if githubLinked}
              <span class="sb-badge linked">Linked</span>
            {:else}
              <a class="sb-link" href={auth.signInUrl}>Link</a>
            {/if}
          </div>
          {#each CLOUD_PROVIDERS as p (p)}
            <div class="sb-row">
              <span class="sb-row-icon">{PROVIDER_ICONS[p]}</span>
              <span class="sb-row-name">{PROVIDER_LABELS[p]}</span>
              {#if !auth.user}
                <span class="sb-hint">sign in first</span>
              {:else if isLinked(p)}
                <span class="sb-badge linked">Linked</span>
                <button class="sb-tiny" onclick={() => disconnect(p)} title="Disconnect">✕</button>
              {:else}
                <button class="sb-link sb-link-btn" onclick={() => linkProvider(p)}>Link</button>
              {/if}
            </div>
          {/each}
        </div>
      {/if}
    </section>

    <!-- IMPORT FROM -->
    <section class="sb-section">
      <button class="sb-header" onclick={() => layout.toggleSection('importFrom')} aria-expanded={layout.sectionOpen.importFrom}>
        <span class="sb-arrow" class:open={layout.sectionOpen.importFrom}>▸</span>
        <span class="sb-label">Import From</span>
      </button>
      {#if layout.sectionOpen.importFrom}
        <div class="sb-rows">
          <button
            class="sb-row sb-row-btn"
            onclick={runGithubSync}
            disabled={!githubCanSync || ghSync === 'syncing'}
            title={githubCanSync ? 'Pull notes from GitHub' : 'Sign in with repo access to import'}
          >
            <span class="sb-row-icon">⎇</span>
            <span class="sb-row-name">GitHub</span>
          </button>
          {#each CLOUD_PROVIDERS as p (p)}
            <button
              class="sb-row sb-row-btn"
              onclick={() => { importProvider = p; }}
              disabled={!isLinked(p)}
              title={isLinked(p) ? `Import a file from ${PROVIDER_LABELS[p]}` : 'Link this service first'}
            >
              <span class="sb-row-icon">{PROVIDER_ICONS[p]}</span>
              <span class="sb-row-name">{PROVIDER_LABELS[p]}</span>
            </button>
          {/each}
        </div>
      {/if}
    </section>

    <!-- SAVE TO -->
    <section class="sb-section">
      <button class="sb-header" onclick={() => layout.toggleSection('saveTo')} aria-expanded={layout.sectionOpen.saveTo}>
        <span class="sb-arrow" class:open={layout.sectionOpen.saveTo}>▸</span>
        <span class="sb-label">Save To</span>
      </button>
      {#if layout.sectionOpen.saveTo}
        <div class="sb-rows">
          <button
            class="sb-row sb-row-btn"
            onclick={runGithubSync}
            disabled={!githubCanSync || ghSync === 'syncing'}
            title={githubCanSync ? 'Push notes to GitHub' : 'Sign in with repo access to save'}
          >
            <span class="sb-row-icon">⎇</span>
            <span class="sb-row-name">GitHub</span>
            {#if ghSync === 'syncing'}<span class="sb-badge">…</span>
            {:else if ghSync === 'success'}<span class="sb-badge linked">✓</span>
            {:else if ghSync === 'error'}<span class="sb-badge err">!</span>{/if}
          </button>
          {#each CLOUD_PROVIDERS as p (p)}
            <button
              class="sb-row sb-row-btn"
              onclick={() => saveToCloud(p)}
              disabled={!isLinked(p) || !files.activeFile || busyProvider === p}
              title={isLinked(p) ? `Save the active note to ${PROVIDER_LABELS[p]}` : 'Link this service first'}
            >
              <span class="sb-row-icon">{PROVIDER_ICONS[p]}</span>
              <span class="sb-row-name">{PROVIDER_LABELS[p]}</span>
              {#if busyProvider === p}<span class="sb-badge">…</span>{/if}
            </button>
          {/each}
        </div>
        {#if ghErr}<div class="sb-inline-err">GitHub: {ghErr}</div>{/if}
        {#if cloudErr}<div class="sb-inline-err">{PROVIDER_LABELS[cloudErr.provider]}: {cloudErr.message}</div>{/if}
      {/if}
    </section>

    <!-- DOCUMENTS -->
    <section class="sb-section">
      <button class="sb-header" onclick={() => layout.toggleSection('documents')} aria-expanded={layout.sectionOpen.documents}>
        <span class="sb-arrow" class:open={layout.sectionOpen.documents}>▸</span>
        <span class="sb-label">Documents</span>
      </button>
      {#if layout.sectionOpen.documents}
        {#snippet fileRow(file: FileEntry)}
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
            <div
              class="file-item-wrapper"
              class:deleting={deletingId === file.id}
              draggable="true"
              ondragstart={() => onDragStart(file.id)}
              ondragend={onDragEnd}
              role="listitem"
            >
              <button
                class="file-item"
                class:active={file.id === files.activeId}
                onclick={() => files.setActive(file.id)}
                ondblclick={() => startRename(file.id, file.name)}
                title="Double-click to rename · drag to a folder"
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
        {/snippet}

        <div class="file-list">
          {#each files.folders as folder (folder.id)}
            {@const children = files.list.filter(f => f.folderId === folder.id)}
            <div
              class="folder"
              class:drag-over={dragOverTarget === folder.id}
              ondragover={(e) => { e.preventDefault(); dragOverTarget = folder.id; }}
              ondragleave={() => { if (dragOverTarget === folder.id) dragOverTarget = null; }}
              ondrop={() => onDrop(folder.id)}
              role="group"
            >
              {#if renamingFolderId === folder.id}
                <div class="folder-header">
                  <span class="folder-icon">📁</span>
                  <input
                    class="rename-input"
                    bind:value={folderRenameValue}
                    onblur={commitFolderRename}
                    onkeydown={handleFolderRenameKeydown}
                    use:focusAndSelect
                  />
                </div>
              {:else}
                <div class="folder-header">
                  <button
                    class="folder-toggle"
                    onclick={() => toggleFolderCollapse(folder.id)}
                    ondblclick={() => startFolderRename(folder.id, folder.name)}
                    title="Double-click to rename"
                  >
                    <span class="sb-arrow" class:open={!collapsedFolders.has(folder.id)}>▸</span>
                    <span class="folder-icon">📁</span>
                    <span class="folder-name">{folder.name}</span>
                    <span class="folder-count">{children.length}</span>
                  </button>
                  <button
                    class="file-delete folder-delete"
                    onclick={() => removeFolder(folder.id, folder.name)}
                    title="Delete folder"
                    aria-label="Delete folder {folder.name}"
                  >✕</button>
                </div>
              {/if}
              {#if !collapsedFolders.has(folder.id)}
                <div class="folder-children">
                  {#each children as file (file.id)}
                    {@render fileRow(file)}
                  {/each}
                  {#if children.length === 0}
                    <div class="folder-empty">Drop files here</div>
                  {/if}
                </div>
              {/if}
            </div>
          {/each}

          <div
            class="unfiled"
            class:drag-over={dragOverTarget === '__unfiled__'}
            ondragover={(e) => { e.preventDefault(); dragOverTarget = '__unfiled__'; }}
            ondragleave={() => { if (dragOverTarget === '__unfiled__') dragOverTarget = null; }}
            ondrop={() => onDrop(null)}
            role="group"
          >
            {#each files.list.filter(f => f.folderId == null) as file (file.id)}
              {@render fileRow(file)}
            {/each}
          </div>
        </div>
      {/if}
    </section>

    {#if deleteError}
      <div class="delete-error">
        <span class="error-text">{deleteError}</span>
        <button class="error-dismiss" onclick={dismissError}>✕</button>
      </div>
    {/if}
  </div>

  <div class="sidebar-foot">
    <button class="foot-btn primary" onclick={() => files.newFile()}>+ New Document</button>
    <button class="foot-btn secondary" onclick={newFolder}>📁 New Folder</button>
    <button class="foot-btn secondary" onclick={saveSession} title="Snapshot of all docs is already auto-saved locally">
      💾 {sessionSaved ? 'Saved ✓' : 'Save Session'}
    </button>
    <button class="foot-btn danger" onclick={deleteActiveDoc} disabled={!files.activeFile}>
      🗑 Delete Document
    </button>
    <button class="foot-btn ghost" onclick={handleOpen}>Open from disk…</button>
  </div>
</div>

{#if importProvider}
  <CloudPicker provider={importProvider} onClose={() => importProvider = null} />
{/if}

<style>
  .sidebar {
    display: flex;
    flex-direction: column;
    height: 100%;
    background: var(--bg-subtle);
  }
  .sidebar-scroll { flex: 1; overflow-y: auto; }
  .sb-section { border-bottom: 1px solid var(--border-subtle); }
  .sb-header {
    display: flex; align-items: center; gap: 0.4rem;
    width: 100%; background: none; border: none; text-align: left;
    padding: 0.5rem 0.6rem; cursor: pointer;
    color: var(--text-muted);
    font-size: 0.62rem; font-weight: 600;
    text-transform: uppercase; letter-spacing: 0.06em;
  }
  .sb-header:hover { color: var(--text); }
  .sb-arrow {
    display: inline-block; width: 0.6rem; font-size: 0.55rem;
    color: var(--text-faint);
    transition: transform 0.15s ease;
  }
  .sb-arrow.open { transform: rotate(90deg); }
  .sb-rows { display: flex; flex-direction: column; padding: 0 0.4rem 0.4rem; }
  .sb-row, .sb-row-btn {
    display: flex; align-items: center; gap: 0.4rem;
    padding: 0.3rem 0.5rem; border: none; border-radius: 4px;
    background: none; color: var(--text);
    font-size: 0.75rem; text-align: left; cursor: default;
  }
  .sb-row-btn { cursor: pointer; }
  .sb-row-btn:hover:not(:disabled) { background: var(--bg-surface); }
  .sb-row-btn:disabled { opacity: 0.45; cursor: not-allowed; }
  .sb-row-icon { width: 1rem; text-align: center; color: var(--text-muted); font-size: 0.85rem; }
  .sb-row-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sb-badge {
    font-size: 0.6rem; font-weight: 600;
    text-transform: uppercase; letter-spacing: 0.04em;
    color: var(--text-muted); background: var(--bg-surface);
    border: 1px solid var(--border);
    padding: 0.05rem 0.35rem; border-radius: 3px;
  }
  .sb-badge.linked {
    color: var(--accent); border-color: var(--accent); background: var(--accent-bg);
  }
  .sb-badge.err { color: var(--danger, #e05252); border-color: var(--danger, #e05252); }
  .sb-link {
    color: var(--accent); text-decoration: none; font-size: 0.7rem; font-weight: 500;
  }
  .sb-link:hover { text-decoration: underline; }
  .sb-link-btn {
    background: none; border: none; padding: 0; cursor: pointer;
    font-family: inherit;
  }
  .sb-hint { font-size: 0.6rem; color: var(--text-faint); font-style: italic; }
  .sb-tiny {
    background: none; border: none; cursor: pointer;
    color: var(--text-faint); font-size: 0.65rem;
    padding: 0 0.2rem; border-radius: 3px;
  }
  .sb-tiny:hover { color: var(--danger, #e05252); }
  .sb-inline-err { font-size: 0.65rem; color: var(--danger, #e05252); padding: 0.2rem 0.7rem 0.4rem; }

  .file-list { padding: 0 0.4rem 0.5rem; }
  .folder { border-radius: 4px; margin-bottom: 0.1rem; }
  .folder.drag-over, .unfiled.drag-over {
    outline: 1px dashed var(--accent); outline-offset: -1px;
    background: var(--accent-bg);
  }
  .folder-header { display: flex; align-items: center; }
  .folder-toggle {
    display: flex; align-items: center; gap: 0.3rem; flex: 1; min-width: 0;
    padding: 0.3rem 0.4rem; border: none; border-radius: 4px;
    background: none; cursor: pointer; text-align: left;
    color: var(--text); font-size: 0.75rem;
  }
  .folder-toggle:hover { background: var(--bg-surface); }
  .folder-icon { font-size: 0.8rem; }
  .folder-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
  .folder-count { font-size: 0.6rem; color: var(--text-faint); }
  .folder-delete { margin-right: 0.2rem; }
  .folder-header:hover .folder-delete { display: inline-block; }
  .folder-children { padding-left: 0.7rem; }
  .folder-empty {
    font-size: 0.62rem; color: var(--text-faint); font-style: italic;
    padding: 0.25rem 0.5rem;
  }
  .unfiled { min-height: 0.5rem; border-radius: 4px; }
  .file-item-wrapper {
    display: flex; align-items: center; gap: 0.2rem; margin-bottom: 0.1rem;
  }
  .file-item-wrapper.deleting .file-delete { opacity: 0.5; }
  .file-item {
    display: flex; align-items: center; gap: 0.3rem;
    flex: 1; min-width: 0; text-align: left;
    padding: 0.3rem 0.5rem; border: none; border-radius: 4px;
    background: none; cursor: pointer;
    color: var(--text-muted); font-size: 0.75rem;
  }
  .file-item:hover { background: var(--bg-surface); }
  .file-item.active {
    background: var(--accent-bg); color: var(--accent);
    border-left: 2px solid var(--accent);
  }
  .file-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .dirty-dot { color: var(--accent); font-weight: bold; }
  .file-delete {
    display: none; flex-shrink: 0;
    padding: 0.2rem 0.4rem; margin-right: 0.2rem;
    border: none; border-radius: 3px;
    background: transparent; color: var(--text-muted);
    cursor: pointer; font-size: 0.7rem;
    transition: color 0.12s, background 0.12s;
  }
  .file-item-wrapper:hover .file-delete { display: inline-block; }
  .file-delete:hover { color: #ff5555; background: rgba(255,85,85,0.1); }
  .file-delete:disabled { opacity: 0.6; cursor: not-allowed; }
  @media (hover: none) and (pointer: coarse) {
    .file-delete { display: inline-block; }
  }
  .rename-input {
    flex: 1; font-size: 0.72rem; font-family: inherit;
    color: var(--accent); background: transparent;
    border: none; border-bottom: 1px solid var(--accent);
    outline: none; padding: 0; min-width: 0;
  }
  .delete-error {
    display: flex; align-items: center; gap: 0.5rem;
    padding: 0.5rem; margin: 0 0.4rem 0.4rem 0.4rem;
    background: rgba(255,85,85,0.1); border: 1px solid #ff5555;
    border-radius: 4px; font-size: 0.7rem; color: #ff5555;
  }
  .error-text { flex: 1; }
  .error-dismiss {
    padding: 0; width: 1rem; height: 1rem;
    border: none; background: transparent; color: #ff5555;
    cursor: pointer; font-size: 0.7rem;
  }
  .sidebar-foot {
    display: flex; flex-direction: column; gap: 0.35rem;
    padding: 0.55rem 0.5rem;
    border-top: 1px solid var(--border);
    background: var(--bg-subtle);
  }
  .foot-btn {
    font-size: 0.72rem; font-weight: 500;
    padding: 0.42rem 0.6rem; border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--bg-surface); color: var(--text);
    cursor: pointer;
    transition: background 0.12s, border-color 0.12s, color 0.12s;
  }
  .foot-btn:hover:not(:disabled) {
    background: var(--accent-bg); border-color: var(--accent); color: var(--accent);
  }
  .foot-btn:disabled { opacity: 0.45; cursor: not-allowed; }
  .foot-btn.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
  .foot-btn.primary:hover:not(:disabled) { opacity: 0.9; color: #fff; }
  .foot-btn.danger { color: #ff5555; }
  .foot-btn.danger:hover:not(:disabled) {
    background: rgba(255,85,85,0.1); border-color: #ff5555; color: #ff5555;
  }
  .foot-btn.ghost {
    background: none; color: var(--text-muted);
    border-color: var(--border-subtle); font-size: 0.68rem;
  }
</style>

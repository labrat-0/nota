<!-- src/lib/components/Sidebar.svelte -->
<script lang="ts">
  import { files, type FileEntry } from '$lib/state/files.svelte';
  import { layout } from '$lib/state/layout.svelte';
  import { folderUi } from '$lib/state/folderUi.svelte';
  import { deleteNote, DeleteError } from '$lib/utils/delete';

  // Optional folder colors — neutral (null) by default.
  const FOLDER_COLORS = ['#e0a23a', '#e0683a', '#e05252', '#d782e0', '#9b6ef0', '#6ea8fe', '#4ec9c9', '#4ec98a', '#9aa3b2'];
  // Curated folder icons; null resets to the default 📁.
  const FOLDER_ICONS = ['📁', '📂', '📝', '💼', '🏠', '🚀', '⭐', '🔥', '💡', '📚', '🎯', '🧪', '🎨', '🔒', '📦', '🌱'];

  let renamingId: string | null = $state(null);
  let renameValue = $state('');
  let renamingFolderId: string | null = $state(null);
  let folderRenameValue = $state('');
  let colorPickerFor = $state<string | null>(null);
  let menu = $state<{ id: string; name: string; x: number; y: number } | null>(null);
  let draggedId: string | null = $state(null);
  let draggedFolderId: string | null = $state(null); // set while reordering a folder
  let dragOverTarget = $state<string | null>(null); // folder id, or '__unfiled__'
  let deleteError: string | null = $state(null);
  let deletingId: string | null = $state(null);
  let sessionSaved = $state(false);
  let sessionSavedTimer: ReturnType<typeof setTimeout> | undefined;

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

  // Create a new document inside a folder and make sure the folder is open so
  // the file is visible.
  function newFileInFolder(folderId: string, folderName: string) {
    const id = files.newFile(folderId);
    if (!folderUi.isExpanded(folderName)) folderUi.toggle(folderName);
    startRename(id, 'untitled.md');
  }

  function openMenu(e: MouseEvent, id: string, name: string) {
    e.preventDefault();
    menu = { id, name, x: e.clientX, y: e.clientY };
  }
  function closeMenu() { menu = null; }

  function removeFolder(id: string, name: string) {
    if (!confirm(`Delete folder "${name}"? Files inside move to Unfiled.`)) return;
    files.deleteFolder(id);
  }

  function collapseAll() {
    const names = files.folders.map(f => f.name);
    folderUi.setAll(names, !folderUi.anyExpanded(names));
  }

  function setColor(id: string, color: string | null) {
    files.setFolderColor(id, color);
  }
  function setIcon(id: string, icon: string | null) {
    files.setFolderIcon(id, icon);
  }

  function onDragStart(id: string) { draggedId = id; }
  function onDragEnd() { draggedId = null; draggedFolderId = null; dragOverTarget = null; }

  function onFolderDragStart(e: DragEvent, id: string) {
    draggedFolderId = id;
    // Don't let a folder drag also register as a file drag.
    e.stopPropagation();
  }

  // Move the dragged folder to sit before the drop-target folder.
  function reorderFolderBefore(targetId: string) {
    if (!draggedFolderId || draggedFolderId === targetId) return;
    const ids = files.orderedFolders.map(f => f.id);
    const from = ids.indexOf(draggedFolderId);
    if (from !== -1) ids.splice(from, 1);
    const to = ids.indexOf(targetId);
    ids.splice(to === -1 ? ids.length : to, 0, draggedFolderId);
    files.reorderFolders(ids);
  }

  function onDrop(folderId: string | null) {
    if (draggedFolderId) {
      // Reordering: only meaningful when dropped on another folder.
      if (folderId) reorderFolderBefore(folderId);
    } else if (draggedId) {
      files.moveToFolder(draggedId, folderId);
    }
    draggedId = null;
    draggedFolderId = null;
    dragOverTarget = null;
  }

  function dismissError() { deleteError = null; }

  function saveSession() {
    files.saveSession();
    sessionSaved = true;
    clearTimeout(sessionSavedTimer);
    sessionSavedTimer = setTimeout(() => { sessionSaved = false; }, 2000);
  }

  async function deleteActiveDoc() {
    const active = files.activeFile;
    if (!active) return;
    if (active.dirty) {
      const ok = confirm(`"${active.name}" has unsaved changes. Delete anyway?`);
      if (!ok) return;
    }
    deletingId = active.id; deleteError = null;
    try {
      // Deletes from GitHub (when signed in) and locally, so it won't re-pull on Sync.
      await deleteNote(active.id, active.name);
    } catch (err) {
      deleteError = err instanceof DeleteError ? err.message : 'Unknown error during delete';
    } finally {
      deletingId = null;
    }
  }
</script>

<div class="sidebar">
  <div class="sidebar-scroll">
    <!-- DOCUMENTS -->
    <section class="sb-section">
      <div class="sb-header-row">
        <button class="sb-header" onclick={() => layout.toggleSection('documents')} aria-expanded={layout.sectionOpen.documents}>
          <span class="sb-arrow" class:open={layout.sectionOpen.documents}>▸</span>
          <span class="sb-label">Documents</span>
        </button>
        {#if files.folders.length > 0}
          <button class="sb-action" onclick={collapseAll} title="Collapse / expand all folders" aria-label="Collapse all folders">⤢</button>
        {/if}
      </div>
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
            </div>
          {/if}
        {/snippet}

        <div class="file-list">
          {#each files.orderedFolders as folder (folder.id)}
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
                  <span class="folder-icon">{folder.icon || '📁'}</span>
                  <input
                    class="rename-input"
                    bind:value={folderRenameValue}
                    onblur={commitFolderRename}
                    onkeydown={handleFolderRenameKeydown}
                    use:focusAndSelect
                  />
                </div>
              {:else}
                <div
                  class="folder-header"
                  style={folder.color ? `border-left:2px solid ${folder.color}` : 'border-left:2px solid transparent'}
                  draggable="true"
                  ondragstart={(e) => onFolderDragStart(e, folder.id)}
                  ondragend={onDragEnd}
                  class:dragging={draggedFolderId === folder.id}
                  oncontextmenu={(e) => openMenu(e, folder.id, folder.name)}
                  role="listitem"
                >
                  <button
                    class="folder-toggle"
                    onclick={() => folderUi.toggle(folder.name)}
                    ondblclick={() => startFolderRename(folder.id, folder.name)}
                    title="Drag to reorder · double-click to rename"
                  >
                    <span class="sb-arrow" class:open={folderUi.isExpanded(folder.name)}>▸</span>
                    <span class="folder-icon">{folder.icon || '📁'}</span>
                    <span class="folder-name" style={folder.color ? `color:${folder.color}` : ''}>{folder.name}</span>
                    <span class="folder-count">{children.length}</span>
                  </button>
                  <button
                    class="folder-action new-in-folder"
                    onclick={() => newFileInFolder(folder.id, folder.name)}
                    title="New document in {folder.name}"
                    aria-label="New document in {folder.name}"
                  >＋</button>
                  <button
                    class="folder-action"
                    onclick={() => colorPickerFor = colorPickerFor === folder.id ? null : folder.id}
                    title="Folder icon & color"
                    aria-label="Style folder {folder.name}"
                  >
                    <span class="color-dot" style={folder.color ? `background:${folder.color}` : ''}></span>
                  </button>
                  <button
                    class="file-delete folder-delete"
                    onclick={() => removeFolder(folder.id, folder.name)}
                    title="Delete folder"
                    aria-label="Delete folder {folder.name}"
                  >✕</button>
                </div>
                {#if colorPickerFor === folder.id}
                  <div class="style-picker">
                    <div class="picker-label">Icon</div>
                    <div class="icon-row">
                      {#each FOLDER_ICONS as ic (ic)}
                        <button
                          class="icon-swatch"
                          class:sel={(folder.icon || '📁') === ic}
                          onclick={() => setIcon(folder.id, ic === '📁' ? null : ic)}
                          aria-label="Icon {ic}"
                        >{ic}</button>
                      {/each}
                    </div>
                    <div class="picker-label">Color</div>
                    <div class="color-row">
                      {#each FOLDER_COLORS as c (c)}
                        <button
                          class="swatch"
                          style="background:{c}"
                          class:sel={folder.color === c}
                          onclick={() => setColor(folder.id, c)}
                          aria-label="Color {c}"
                        ></button>
                      {/each}
                      <label class="swatch custom" title="Custom color">
                        <input
                          type="color"
                          value={folder.color ?? '#888888'}
                          oninput={(e) => setColor(folder.id, e.currentTarget.value)}
                          aria-label="Custom color"
                        />
                      </label>
                      <button class="swatch none" class:sel={!folder.color} onclick={() => setColor(folder.id, null)} title="No color" aria-label="No color">✕</button>
                    </div>
                  </div>
                {/if}
              {/if}
              {#if folderUi.isExpanded(folder.name)}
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
    <button class="foot-btn danger" onclick={deleteActiveDoc} disabled={!files.activeFile || deletingId != null}>
      🗑 Delete Document
    </button>
    <div class="sb-credit">
      <em>created with ☕ by <a href="https://ratlabs.tech" target="_blank" rel="noopener noreferrer">labrat mick</a></em>
    </div>
  </div>

  {#if menu}
    <!-- Click-away backdrop + the folder context menu. -->
    <button class="menu-backdrop" onclick={closeMenu} oncontextmenu={(e) => { e.preventDefault(); closeMenu(); }} aria-label="Close menu"></button>
    <div class="ctx-menu" style="left:{menu.x}px; top:{menu.y}px" role="menu">
      <button role="menuitem" onclick={() => { const m = menu!; closeMenu(); startFolderRename(m.id, m.name); }}>✏️ Rename</button>
      <button role="menuitem" onclick={() => { const m = menu!; closeMenu(); newFileInFolder(m.id, m.name); }}>＋ New document</button>
      <button role="menuitem" onclick={() => { colorPickerFor = menu!.id; closeMenu(); }}>🎨 Icon & color</button>
      <div class="ctx-sep"></div>
      <button role="menuitem" class="ctx-danger" onclick={() => { const m = menu!; closeMenu(); removeFolder(m.id, m.name); }}>🗑 Delete folder</button>
    </div>
  {/if}
</div>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') closeMenu(); }} />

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

  .file-list { padding: 0 0.4rem 0.5rem; }
  .folder { border-radius: 4px; margin-bottom: 0.1rem; }
  .folder.drag-over, .unfiled.drag-over {
    outline: 1px dashed var(--accent); outline-offset: -1px;
    background: var(--accent-bg);
  }
  .folder-header { display: flex; align-items: center; }
  .folder-header.dragging { opacity: 0.45; }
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
  .folder-action {
    background: none; border: none; cursor: pointer; padding: 0 0.25rem;
    display: inline-flex; align-items: center; opacity: 0.5;
  }
  .folder-header:hover .folder-action { opacity: 1; }
  .new-in-folder {
    font-size: 0.9rem; line-height: 1; color: var(--text-muted);
    opacity: 0; padding: 0 0.2rem;
  }
  .folder-header:hover .new-in-folder { opacity: 0.6; }
  .new-in-folder:hover { opacity: 1 !important; color: var(--accent); }

  .menu-backdrop {
    position: fixed; inset: 0; z-index: 40;
    background: none; border: none; padding: 0; cursor: default;
  }
  .ctx-menu {
    position: fixed; z-index: 41; min-width: 11rem;
    background: var(--bg-surface); border: 1px solid var(--border);
    border-radius: 7px; padding: 0.3rem;
    box-shadow: 0 6px 24px rgba(0,0,0,0.25);
    display: flex; flex-direction: column;
  }
  .ctx-menu button {
    display: flex; align-items: center; gap: 0.5rem;
    width: 100%; text-align: left;
    padding: 0.4rem 0.55rem; border: none; border-radius: 4px;
    background: none; cursor: pointer;
    color: var(--text); font-size: 0.76rem;
  }
  .ctx-menu button:hover { background: var(--accent-bg); color: var(--accent); }
  .ctx-menu .ctx-danger { color: #ff5555; }
  .ctx-menu .ctx-danger:hover { background: rgba(255,85,85,0.12); color: #ff5555; }
  .ctx-sep { height: 1px; margin: 0.25rem 0.2rem; background: var(--border-subtle); }
  .color-dot {
    width: 0.7rem; height: 0.7rem; border-radius: 50%;
    border: 1px solid var(--border); display: inline-block;
    background: var(--bg-surface);
  }
  .style-picker {
    padding: 0.4rem 0.5rem 0.5rem 1.4rem;
  }
  .picker-label {
    font-size: 0.56rem; font-weight: 600; text-transform: uppercase;
    letter-spacing: 0.06em; color: var(--text-faint);
    margin: 0.25rem 0 0.25rem;
  }
  .icon-row, .color-row { display: flex; flex-wrap: wrap; gap: 0.3rem; }
  .icon-swatch {
    width: 1.35rem; height: 1.35rem; padding: 0;
    border: 1px solid transparent; border-radius: 5px;
    background: none; cursor: pointer; font-size: 0.85rem;
    display: grid; place-items: center; line-height: 1;
  }
  .icon-swatch:hover { background: var(--bg-surface); }
  .icon-swatch.sel { border-color: var(--accent); background: var(--accent-bg); }
  .swatch {
    width: 1rem; height: 1rem; border-radius: 50%;
    border: 1px solid var(--border); cursor: pointer; padding: 0;
  }
  .swatch.sel { outline: 2px solid var(--text); outline-offset: 1px; }
  .swatch.none {
    background: var(--bg-surface); color: var(--text-faint);
    font-size: 0.6rem; line-height: 1; display: grid; place-items: center;
  }
  .swatch.custom {
    position: relative; overflow: hidden;
    background: conic-gradient(#e05252, #e0a23a, #4ec98a, #6ea8fe, #9b6ef0, #e05252);
    display: grid; place-items: center;
  }
  .swatch.custom input[type="color"] {
    position: absolute; inset: 0; opacity: 0;
    width: 100%; height: 100%; padding: 0; border: none; cursor: pointer;
  }
  .sb-header-row { display: flex; align-items: center; }
  .sb-header-row .sb-header { width: auto; flex: 1; }
  .sb-action {
    background: none; border: none; cursor: pointer;
    color: var(--text-faint); font-size: 0.8rem;
    padding: 0 0.6rem; margin-left: auto;
  }
  .sb-action:hover { color: var(--text); }
  .sb-credit {
    text-align: center; font-size: 0.62rem; color: var(--text-faint);
    padding-top: 0.2rem;
  }
  .sb-credit a { color: var(--text-muted); text-decoration: none; }
  .sb-credit a:hover { color: var(--accent); text-decoration: underline; }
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
    box-shadow: var(--accent-glow);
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
  .folder-header:hover .file-delete { display: inline-block; }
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
  .foot-btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-fg); box-shadow: var(--accent-glow); }
  .foot-btn.primary:hover:not(:disabled) { opacity: 0.9; color: var(--accent-fg); }
  .foot-btn.danger { color: #ff5555; }
  .foot-btn.danger:hover:not(:disabled) {
    background: rgba(255,85,85,0.1); border-color: #ff5555; color: #ff5555;
  }
</style>

<script lang="ts">
  import { theme } from '$lib/state/theme.svelte';
  import { files } from '$lib/state/files.svelte';
  import { focus } from '$lib/state/focus.svelte';
  import { auth, type CloudProvider } from '$lib/state/auth.svelte';
  import { convertDocxToMarkdown } from '$lib/utils/docx';
  import { exportToFormat, type ExportFormat, ExportError } from '$lib/utils/export';
  import { exportAsPdf, PdfError } from '$lib/utils/pdf';
  import { openFile } from '$lib/utils/fsa';
  import {
    uploadFile, CloudError,
    CLOUD_PROVIDERS, PROVIDER_LABELS, PROVIDER_ICONS,
  } from '$lib/utils/cloud';
  import AIModal from '$lib/components/AIModal.svelte';
  import TableEditor from '$lib/components/TableEditor.svelte';
  import SettingsModal from '$lib/components/SettingsModal.svelte';
  import CloudPicker from '$lib/components/CloudPicker.svelte';
  import ConnectModal from '$lib/components/ConnectModal.svelte';
  import { editorBus } from '$lib/state/editor-bus.svelte';
  import { syncAndReplace, SyncError } from '$lib/utils/sync';

  let fileInput: HTMLInputElement;
  let showAI = $state(false);
  let showTableEditor = $state(false);
  let showInsertMenu = $state(false);
  let showExportMenu = $state(false);
  let showImportMenu = $state(false);
  let showAccountMenu = $state(false);
  let showSettings = $state(false);
  let showConnect = $state(false);
  let mobileMenuOpen = $state(false);

  function closeMobileMenu() { mobileMenuOpen = false; }
  function runMobile(fn: () => void) { fn(); mobileMenuOpen = false; }

  // Ready-made markdown snippets for the Insert hub. They render as fenced
  // code in the preview today; live diagram rendering can be layered on later.
  const SNIPPETS: Record<string, string> = {
    flowchart: '```mermaid\nflowchart TD\n  A[Start] --> B{Decision}\n  B -->|Yes| C[Do this]\n  B -->|No| D[Do that]\n```',
    sequence: '```mermaid\nsequenceDiagram\n  Alice->>Bob: Request\n  Bob-->>Alice: Response\n```',
    gantt: '```mermaid\ngantt\n  title Project plan\n  dateFormat YYYY-MM-DD\n  section Phase 1\n  Task A :a1, 2026-01-01, 7d\n  Task B :after a1, 5d\n```',
    pie: '```mermaid\npie title Distribution\n  "A" : 40\n  "B" : 35\n  "C" : 25\n```',
    tasklist: '- [ ] First task\n- [ ] Second task\n- [x] Completed task',
    callout: '> **Note:** Add your callout text here.',
    code: '```js\n// your code here\n```',
    details: '<details>\n<summary>Click to expand</summary>\n\nHidden content here.\n\n</details>',
    divider: '\n---\n',
  };

  function insertSnippet(key: keyof typeof SNIPPETS) {
    editorBus.insert('\n' + SNIPPETS[key] + '\n');
    showInsertMenu = false;
  }
  let exportError = $state<string | null>(null);
  let importToast = $state<string | null>(null);
  let importToastTimer: ReturnType<typeof setTimeout> | undefined;

  // Cloud import/save state.
  let importProvider = $state<CloudProvider | null>(null);
  let busyProvider = $state<CloudProvider | null>(null);
  let cloudErr = $state<{ provider: CloudProvider; message: string } | null>(null);
  const isLinked = (p: CloudProvider) => !!auth.user?.connected?.[p];

  type SyncState = 'idle' | 'syncing' | 'success' | 'error'
  let syncState = $state<SyncState>('idle')
  let syncError = $state<string | null>(null)

  function closeMenus() {
    showInsertMenu = false; showExportMenu = false; showImportMenu = false; showAccountMenu = false;
  }

  function toggleAccountMenu() {
    showAccountMenu = !showAccountMenu
    showInsertMenu = false
    showExportMenu = false
    showImportMenu = false
  }

  async function handleOpenDisk() {
    showImportMenu = false;
    const result = await openFile();
    if (!result) return;
    files.addFile({ name: result.name, content: result.content, handle: result.handle, dirty: false });
  }

  async function saveToCloud(provider: CloudProvider) {
    const active = files.activeFile;
    if (!active || busyProvider) return;
    showExportMenu = false;
    busyProvider = provider;
    cloudErr = null;
    try {
      const opts: { repo?: string } = {};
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

  async function handleSync() {
    if (syncState === 'syncing') return
    syncState = 'syncing'
    syncError = null
    try {
      await syncAndReplace()
      syncState = 'success'
      setTimeout(() => { syncState = 'idle' }, 2000)
    } catch (err) {
      syncState = 'error'
      syncError = err instanceof SyncError ? err.message : 'Sync failed'
    }
  }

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

  async function handleExport(format: 'md' | 'pdf' | ExportFormat) {
    const active = files.activeFile;
    if (!active) return;

    exportError = null;
    showExportMenu = false;

    try {
      if (format === 'md') {
        exportMd();
      } else if (format === 'pdf') {
        await exportAsPdf(active.content, active.name);
      } else {
        await exportToFormat(active.content, format, active.name);
      }
    } catch (err) {
      if (err instanceof ExportError || err instanceof PdfError) {
        exportError = err.message;
      } else {
        exportError = 'Export failed';
      }
    }
  }

  function handleWindowClick(e: MouseEvent) {
    if (!(e.target as HTMLElement).closest('.menu-wrapper')) {
      closeMenus();
    }
  }

  async function handleDocxImport(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    showImportMenu = false;
    const md = await convertDocxToMarkdown(file);
    const newName = file.name.replace(/\.docx$/i, '.md');
    files.addFile({ name: newName, content: md, handle: null, dirty: true });
    fileInput.value = '';
    importToast = `Imported as ${newName} — original file kept`;
    clearTimeout(importToastTimer);
    importToastTimer = setTimeout(() => { importToast = null; }, 4000);
  }
</script>

<svelte:window onclick={handleWindowClick} onkeydown={(e) => { if (e.key === 'Escape') mobileMenuOpen = false; }} />

<header class="toolbar">
 <div class="tb-desktop">
  <div class="toolbar-left">
    <span class="logo">
      <img class="logo-img" src="/icons/icon_192x192.png" alt="Nota" width="20" height="20" />
      nota
    </span>
    {#if files.activeFile}
      <span class="filename" class:dirty={files.activeFile.dirty}>
        {files.activeFile.name}{files.activeFile.dirty ? ' •' : ''}
      </span>
    {/if}
  </div>

  <div class="toolbar-center">
    {#if auth.user}
      <button
        class="btn-secondary sync-btn"
        onclick={handleSync}
        disabled={syncState === 'syncing'}
        title={syncState === 'error'
          ? (syncError ?? 'Sync failed')
          : syncState === 'syncing'
            ? 'Syncing…'
            : syncState === 'success'
              ? 'Synced'
              : 'Sync to GitHub'}
        class:sync-error={syncState === 'error'}
        class:sync-success={syncState === 'success'}
        aria-label="Sync to GitHub"
      >
        <svg class="gh-icon" viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
          <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
        </svg>
        {#if syncState === 'syncing'}
          Syncing…
        {:else if syncState === 'success'}
          Synced ✓
        {:else if syncState === 'error'}
          Sync error
        {:else}
          Sync
        {/if}
      </button>
    {/if}

    <button class="btn-icon focus-btn" onclick={focus.enter} title="Focus mode (F11)" aria-label="Enter focus mode">
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/>
        <circle cx="12" cy="12" r="3"/>
      </svg>
    </button>

    <div class="menu-wrapper">
      <button
        class="btn-secondary import-btn"
        onclick={() => { showImportMenu = !showImportMenu; showExportMenu = false; showInsertMenu = false; showAccountMenu = false; }}
        title="Import a document"
        aria-label="Import document"
        aria-haspopup="menu"
        aria-expanded={showImportMenu}
      >
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="17 8 12 3 7 8"/>
          <line x1="12" y1="3" x2="12" y2="15"/>
        </svg>
        Import ▾
      </button>
      {#if showImportMenu}
        <div class="menu-dropdown" role="menu">
          <button onclick={handleOpenDisk} class="menu-option">From disk…</button>
          <button onclick={() => { fileInput.click(); }} class="menu-option">Import .docx…</button>
          {#if auth.user}
            <div class="menu-divider"></div>
            <span class="menu-heading">From cloud</span>
            {#each CLOUD_PROVIDERS as p (p)}
              <button
                onclick={() => { importProvider = p; showImportMenu = false; }}
                class="menu-option"
                disabled={!isLinked(p)}
                title={isLinked(p) ? `Import from ${PROVIDER_LABELS[p]}` : 'Link this service first'}
              >
                {PROVIDER_ICONS[p]} {PROVIDER_LABELS[p]}
              </button>
            {/each}
          {/if}
          <div class="menu-divider"></div>
          <button onclick={() => { showConnect = true; showImportMenu = false; }} class="menu-option">+ Connect service…</button>
        </div>
      {/if}
    </div>

    <div class="menu-wrapper">
      <button
        class="btn-secondary ai-btn"
        onclick={() => { showInsertMenu = !showInsertMenu; showExportMenu = false; showImportMenu = false; showAccountMenu = false; }}
        title="Insert — AI, tables, diagrams, blocks"
        aria-label="Insert menu"
        aria-haspopup="menu"
        aria-expanded={showInsertMenu}
      >
        <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true">
          <path d="M12 2l1.9 5.6L19.5 9.5 13.9 11.4 12 17l-1.9-5.6L4.5 9.5l5.6-1.9zM19 14l.95 2.8L22.75 17.75 19.95 18.7 19 21.5l-.95-2.8L15.25 17.75 18.05 16.8z"/>
        </svg>
        Insert ▾
      </button>
      {#if showInsertMenu}
        <div class="menu-dropdown" role="menu">
          <button onclick={() => { showAI = true; showInsertMenu = false; }} class="menu-option">✨ AI Generate…</button>
          <button onclick={() => { showTableEditor = true; showInsertMenu = false; }} class="menu-option" disabled={!files.activeFile}>▦ Table…</button>
          <div class="menu-divider"></div>
          <span class="menu-heading">Diagrams</span>
          <button onclick={() => insertSnippet('flowchart')} class="menu-option" disabled={!files.activeFile}>Flowchart</button>
          <button onclick={() => insertSnippet('sequence')} class="menu-option" disabled={!files.activeFile}>Sequence</button>
          <button onclick={() => insertSnippet('gantt')} class="menu-option" disabled={!files.activeFile}>Gantt chart</button>
          <button onclick={() => insertSnippet('pie')} class="menu-option" disabled={!files.activeFile}>Pie chart</button>
          <div class="menu-divider"></div>
          <span class="menu-heading">Blocks</span>
          <button onclick={() => insertSnippet('tasklist')} class="menu-option" disabled={!files.activeFile}>Task list</button>
          <button onclick={() => insertSnippet('callout')} class="menu-option" disabled={!files.activeFile}>Callout</button>
          <button onclick={() => insertSnippet('code')} class="menu-option" disabled={!files.activeFile}>Code block</button>
          <button onclick={() => insertSnippet('details')} class="menu-option" disabled={!files.activeFile}>Collapsible</button>
          <button onclick={() => insertSnippet('divider')} class="menu-option" disabled={!files.activeFile}>Divider</button>
        </div>
      {/if}
    </div>

    <div class="menu-wrapper">
      <button
        class="btn-secondary"
        onclick={() => { showExportMenu = !showExportMenu; showInsertMenu = false; showAccountMenu = false; }}
        disabled={!files.activeFile}
        title="Export current file"
        aria-haspopup="menu"
        aria-expanded={showExportMenu}
      >
        Export ▾
      </button>
      {#if showExportMenu}
        <div class="menu-dropdown" role="menu">
          <button onclick={() => handleExport('md')} class="menu-option">.md (Markdown)</button>
          <button onclick={() => handleExport('pdf')} class="menu-option">PDF (Print)</button>
          <button onclick={() => handleExport('html')} class="menu-option">HTML</button>
          <button onclick={() => handleExport('docx')} class="menu-option">DOCX (Word)</button>
          <button onclick={() => handleExport('epub')} class="menu-option">EPUB (eBook)</button>
          <button onclick={() => handleExport('rst')} class="menu-option">RST (reStructuredText)</button>
          {#if auth.user}
            <div class="menu-divider"></div>
            <span class="menu-heading">Save to cloud</span>
            {#each CLOUD_PROVIDERS as p (p)}
              <button
                onclick={() => saveToCloud(p)}
                class="menu-option"
                disabled={!isLinked(p) || busyProvider === p}
                title={isLinked(p) ? `Save to ${PROVIDER_LABELS[p]}` : 'Link this service first'}
              >
                {PROVIDER_ICONS[p]} {PROVIDER_LABELS[p]}{busyProvider === p ? ' …' : ''}
              </button>
            {/each}
          {/if}
        </div>
      {/if}
    </div>

    <button
      class="btn-icon"
      onclick={() => { showSettings = true; showInsertMenu = false; showExportMenu = false; showAccountMenu = false; }}
      title="Settings"
      aria-label="Open settings"
    >
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="3"/>
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
      </svg>
    </button>

    <input
      bind:this={fileInput}
      type="file"
      accept=".docx"
      style="display:none"
      onchange={handleDocxImport}
    />
  </div>

  <div class="toolbar-right">
    <button class="btn-icon" onclick={() => location.reload()} title="Refresh page" aria-label="Refresh page">
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M23 4v6h-6"/>
        <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
      </svg>
    </button>

    <button class="btn-icon" onclick={() => theme.toggle()} aria-label="Toggle dark mode">
      {theme.dark ? '☀️' : '🌙'}
    </button>

    <div class="menu-wrapper">
      {#if auth.user}
        <button
          class="account-trigger"
          onclick={toggleAccountMenu}
          title={auth.user.login}
          aria-label="Account menu"
          aria-haspopup="menu"
          aria-expanded={showAccountMenu}
        >
          {#if auth.user.avatar_url}
            <img class="avatar" src={auth.user.avatar_url} alt={auth.user.login} />
          {:else}
            <span class="avatar avatar-fallback">{auth.user.login.charAt(0).toUpperCase()}</span>
          {/if}
        </button>
        {#if showAccountMenu}
          <div class="menu-dropdown account-dropdown" role="menu">
            <div class="account-header">
              {#if auth.user.avatar_url}
                <img class="avatar" src={auth.user.avatar_url} alt={auth.user.login} />
              {:else}
                <span class="avatar avatar-fallback">{auth.user.login.charAt(0).toUpperCase()}</span>
              {/if}
              <span class="account-login">{auth.user.login}</span>
            </div>
            <div class="menu-divider"></div>
            <span class="menu-credits">
              Plan
              <span class="menu-plan">{auth.user.plan === 'pro' ? 'Pro' : 'Free'}</span>
            </span>
            <div class="menu-divider"></div>
            {#if !auth.user.has_repo_scope}
              <div class="menu-divider"></div>
              <span class="menu-notice">Repo access needed — <a href={auth.signInUrl} class="sync-reconnect">Reconnect</a></span>
            {/if}
            <div class="menu-divider"></div>
            <button onclick={() => { showConnect = true; showAccountMenu = false; }} class="menu-option">Connect services…</button>
            <div class="menu-divider"></div>
            <button onclick={() => { auth.logout(); showAccountMenu = false; }} class="menu-option">Sign Out</button>
          </div>
        {/if}
      {:else}
        <a class="btn-secondary" href={auth.signInUrl}>Sign in</a>
      {/if}
    </div>

    {#if auth.error}
      <span class="auth-error">{auth.error}</span>
    {/if}
    {#if exportError}
      <span class="export-error">{exportError}</span>
    {/if}
  </div>
 </div>

 <!-- Mobile: minimal bar — logo + filename + ••• -->
 <div class="tb-mobile">
   <span class="logo">
     <img class="logo-img" src="/icons/icon_192x192.png" alt="Nota" width="20" height="20" />
     <span class="mb-filename">{files.activeFile?.name || 'Nota'}{files.activeFile?.dirty ? ' •' : ''}</span>
   </span>
   <button class="btn-icon mb-more" onclick={() => mobileMenuOpen = true} aria-label="Menu" aria-haspopup="menu">⋯</button>
 </div>
</header>

{#if mobileMenuOpen}
  <div class="sheet-overlay" role="presentation" onclick={(e) => { if (e.target === e.currentTarget) closeMobileMenu(); }}>
    <div class="sheet">
      <div class="sheet-grip"></div>

      <span class="menu-heading">Document</span>
      <div class="sheet-grid">
        <button class="sheet-btn" onclick={() => runMobile(() => files.newFile())}>＋ New doc</button>
        <button class="sheet-btn" onclick={() => runMobile(() => files.newFolder())}>📁 New folder</button>
        <button class="sheet-btn" onclick={() => runMobile(handleOpenDisk)}>From disk…</button>
        <button class="sheet-btn" onclick={() => runMobile(() => fileInput.click())}>Import .docx…</button>
      </div>

      <span class="menu-heading">Insert</span>
      <div class="sheet-grid">
        <button class="sheet-btn" onclick={() => runMobile(() => showAI = true)}>✨ AI</button>
        <button class="sheet-btn" disabled={!files.activeFile} onclick={() => runMobile(() => showTableEditor = true)}>▦ Table</button>
        <button class="sheet-btn" disabled={!files.activeFile} onclick={() => runMobile(() => insertSnippet('flowchart'))}>Flowchart</button>
        <button class="sheet-btn" disabled={!files.activeFile} onclick={() => runMobile(() => insertSnippet('sequence'))}>Sequence</button>
        <button class="sheet-btn" disabled={!files.activeFile} onclick={() => runMobile(() => insertSnippet('gantt'))}>Gantt</button>
        <button class="sheet-btn" disabled={!files.activeFile} onclick={() => runMobile(() => insertSnippet('pie'))}>Pie</button>
        <button class="sheet-btn" disabled={!files.activeFile} onclick={() => runMobile(() => insertSnippet('tasklist'))}>Task list</button>
        <button class="sheet-btn" disabled={!files.activeFile} onclick={() => runMobile(() => insertSnippet('callout'))}>Callout</button>
        <button class="sheet-btn" disabled={!files.activeFile} onclick={() => runMobile(() => insertSnippet('code'))}>Code</button>
        <button class="sheet-btn" disabled={!files.activeFile} onclick={() => runMobile(() => insertSnippet('details'))}>Collapsible</button>
        <button class="sheet-btn" disabled={!files.activeFile} onclick={() => runMobile(() => insertSnippet('divider'))}>Divider</button>
      </div>

      <span class="menu-heading">Export</span>
      <div class="sheet-grid">
        <button class="sheet-btn" disabled={!files.activeFile} onclick={() => runMobile(() => handleExport('md'))}>.md</button>
        <button class="sheet-btn" disabled={!files.activeFile} onclick={() => runMobile(() => handleExport('pdf'))}>PDF</button>
        <button class="sheet-btn" disabled={!files.activeFile} onclick={() => runMobile(() => handleExport('html'))}>HTML</button>
        <button class="sheet-btn" disabled={!files.activeFile} onclick={() => runMobile(() => handleExport('docx'))}>DOCX</button>
        <button class="sheet-btn" disabled={!files.activeFile} onclick={() => runMobile(() => handleExport('epub'))}>EPUB</button>
        <button class="sheet-btn" disabled={!files.activeFile} onclick={() => runMobile(() => handleExport('rst'))}>RST</button>
      </div>

      {#if auth.user}
        <span class="menu-heading">Sync & cloud</span>
        <div class="sheet-grid">
          <button class="sheet-btn" onclick={() => runMobile(handleSync)}>⎇ Sync GitHub</button>
          {#each CLOUD_PROVIDERS as p (p)}
            {#if isLinked(p)}
              <button class="sheet-btn" disabled={!files.activeFile} onclick={() => runMobile(() => saveToCloud(p))}>↑ {PROVIDER_LABELS[p]}</button>
              <button class="sheet-btn" onclick={() => runMobile(() => importProvider = p)}>↓ {PROVIDER_LABELS[p]}</button>
            {/if}
          {/each}
          <button class="sheet-btn" onclick={() => runMobile(() => showConnect = true)}>Connect services…</button>
        </div>
      {/if}

      <span class="menu-heading">View</span>
      <div class="sheet-grid">
        <button class="sheet-btn" onclick={() => runMobile(() => theme.toggle())}>{theme.dark ? '☀️ Light' : '🌙 Dark'}</button>
        <button class="sheet-btn" onclick={() => runMobile(() => focus.enter())}>🎯 Focus</button>
        <button class="sheet-btn" onclick={() => runMobile(() => showSettings = true)}>⚙ Settings</button>
        <button class="sheet-btn" onclick={() => runMobile(() => location.reload())}>↻ Refresh</button>
      </div>

      <span class="menu-heading">Account</span>
      <div class="sheet-grid">
        {#if auth.user}
          <span class="sheet-account">{auth.user.login}</span>
          <button class="sheet-btn" onclick={() => runMobile(() => auth.logout())}>Sign out</button>
        {:else}
          <a class="sheet-btn" href={auth.signInUrl} onclick={closeMobileMenu}>Sign in with GitHub</a>
        {/if}
      </div>

      <button class="sheet-close" onclick={closeMobileMenu}>Close</button>
    </div>
  </div>
{/if}

{#if importToast}
  <div class="import-toast" role="status">
    <span>{importToast}</span>
    <button class="toast-dismiss" onclick={() => importToast = null} aria-label="Dismiss">✕</button>
  </div>
{/if}

{#if showSettings}
  <SettingsModal onClose={() => showSettings = false} />
{/if}

{#if showAI}
  <AIModal onClose={() => showAI = false} />
{/if}

{#if showTableEditor}
  <TableEditor onClose={() => showTableEditor = false} />
{/if}

{#if importProvider}
  <CloudPicker provider={importProvider} onClose={() => importProvider = null} />
{/if}

{#if showConnect}
  <ConnectModal onClose={() => showConnect = false} />
{/if}

{#if cloudErr}
  <div class="import-toast" role="status">
    <span>{PROVIDER_LABELS[cloudErr.provider]}: {cloudErr.message}</span>
    <button class="toast-dismiss" onclick={() => cloudErr = null} aria-label="Dismiss">✕</button>
  </div>
{/if}

<style>
  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 44px;
    padding: 0 1rem;
    border-bottom: 1px solid var(--border);
    background: var(--bg-subtle);
    flex-shrink: 0;
  }

  /* Desktop layout fills the bar; mobile bar is hidden until the breakpoint. */
  .tb-desktop {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
  }
  .tb-mobile { display: none; }

  .toolbar-left, .toolbar-center, .toolbar-right {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }

  /* Left and right zones share the slack so the center group sits centered. */
  .toolbar-left { flex: 1; justify-content: flex-start; min-width: 0; }
  .toolbar-center { flex-wrap: wrap; justify-content: center; }
  .toolbar-right { flex: 1; justify-content: flex-end; }

  .logo {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    font-size: 0.95rem;
    font-weight: 800;
    letter-spacing: -0.04em;
    color: var(--text);
  }

  .logo-img {
    width: 20px;
    height: 20px;
    border-radius: 4px;
    flex-shrink: 0;
  }

  .filename {
    font-size: 0.75rem;
    color: var(--text-muted);
    padding-left: 0.5rem;
    border-left: 1px solid var(--border);
  }

  .filename.dirty {
    color: var(--text);
    font-weight: 500;
  }

  .btn-secondary {
    font-size: 0.75rem;
    font-weight: 500;
    padding: 0.28rem 0.7rem;
    border: 1px solid var(--border);
    border-radius: 5px;
    background: var(--bg-surface);
    color: var(--text);
    cursor: pointer;
    transition: background 0.12s, border-color 0.12s, color 0.12s;
    white-space: nowrap;
  }

  .btn-secondary:hover {
    background: var(--accent-bg);
    border-color: var(--accent);
    color: var(--accent);
  }

  .btn-secondary:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .btn-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 5px;
    cursor: pointer;
    color: var(--text);
    font-size: 0.9rem;
    line-height: 1;
    padding: 0.32rem 0.45rem;
    transition: background 0.12s, border-color 0.12s, color 0.12s;
  }

  .btn-icon:hover {
    background: var(--accent-bg);
    border-color: var(--accent);
    color: var(--accent);
  }

  .focus-btn svg {
    display: block;
  }

  .sync-btn, .ai-btn, .import-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }

  .ai-btn svg, .import-btn svg {
    display: block;
  }

  .auth-error {
    font-size: 0.75rem;
    color: var(--danger, #e05252);
  }

  .gh-icon {
    display: block;
  }

  .sync-btn.sync-success {
    color: var(--accent);
    border-color: var(--accent);
  }

  .sync-btn.sync-error {
    color: var(--danger, #e05252);
    border-color: var(--danger, #e05252);
  }

  .sync-reconnect {
    color: var(--accent);
    text-decoration: none;
  }

  .sync-reconnect:hover {
    text-decoration: underline;
  }

  .menu-wrapper {
    position: relative;
    display: flex;
    align-items: center;
  }

  .menu-dropdown {
    position: absolute;
    top: 100%;
    right: 0;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 5px;
    min-width: 180px;
    z-index: 20;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
    margin-top: 4px;
    padding: 0.25rem 0;
    display: flex;
    flex-direction: column;
  }

  .menu-option {
    display: block;
    width: 100%;
    text-align: left;
    padding: 0.45rem 0.7rem;
    border: none;
    background: none;
    color: var(--text);
    cursor: pointer;
    font-size: 0.75rem;
    transition: background 0.12s;
  }

  .menu-option:hover:not(:disabled) {
    background: var(--accent-bg);
    color: var(--accent);
  }

  .menu-option:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .menu-divider {
    height: 1px;
    background: var(--border);
    margin: 0.25rem 0;
  }

  .menu-heading {
    font-size: 0.62rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-muted);
    padding: 0.3rem 0.7rem 0.15rem;
  }

  .menu-notice {
    font-size: 0.7rem;
    color: var(--text-muted);
    padding: 0.35rem 0.7rem;
    line-height: 1.4;
  }

  .menu-credits {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.72rem;
    color: var(--text);
    padding: 0.35rem 0.7rem;
  }

  .menu-plan {
    font-size: 0.6rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--accent);
    background: var(--accent-bg);
    padding: 0.05rem 0.3rem;
    border-radius: 3px;
  }

  .account-header {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 0.7rem;
  }

  .account-login {
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .account-trigger {
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
    display: flex;
    align-items: center;
    border-radius: 50%;
  }

  .avatar {
    width: 26px;
    height: 26px;
    border-radius: 50%;
    border: 1px solid var(--border);
    object-fit: cover;
    display: block;
  }

  .avatar-fallback {
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--accent-bg);
    color: var(--accent);
    font-size: 0.72rem;
    font-weight: 700;
  }

  .account-trigger:hover .avatar {
    border-color: var(--accent);
  }

  .export-error {
    font-size: 0.75rem;
    color: var(--danger, #e05252);
    margin-left: 0.25rem;
  }

  .import-toast {
    position: fixed;
    bottom: 1rem;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 0.6rem;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 0.5rem 0.8rem;
    font-size: 0.75rem;
    color: var(--text);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
    z-index: 120;
  }

  .toast-dismiss {
    background: none;
    border: none;
    cursor: pointer;
    color: var(--text-muted);
    font-size: 0.75rem;
    line-height: 1;
    padding: 0.1rem 0.25rem;
  }

  .toast-dismiss:hover {
    color: var(--text);
  }

  /* ---- Mobile bar + slide-up action sheet ---- */
  .tb-mobile {
    width: 100%;
    align-items: center;
    justify-content: space-between;
  }
  .mb-filename {
    font-size: 0.85rem; font-weight: 600; color: var(--text);
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 60vw;
  }
  .mb-more { font-size: 1.1rem; line-height: 1; }

  .sheet-overlay {
    position: fixed; inset: 0; z-index: 140;
    background: rgba(0,0,0,0.45);
    display: flex; align-items: flex-end;
  }
  .sheet {
    width: 100%; max-height: 80vh; overflow-y: auto;
    background: var(--bg-surface);
    border-top-left-radius: 14px; border-top-right-radius: 14px;
    border-top: 1px solid var(--border);
    padding: 0.4rem 0.9rem calc(1rem + env(safe-area-inset-bottom));
    box-shadow: 0 -8px 32px rgba(0,0,0,0.3);
    animation: sheet-up 0.18s ease-out;
  }
  @keyframes sheet-up { from { transform: translateY(100%); } to { transform: translateY(0); } }
  .sheet-grip {
    width: 36px; height: 4px; border-radius: 2px;
    background: var(--border); margin: 0.4rem auto 0.6rem;
  }
  .sheet-grid {
    display: grid; grid-template-columns: 1fr 1fr; gap: 0.4rem;
    margin: 0.3rem 0 0.7rem;
  }
  .sheet-btn {
    display: flex; align-items: center; gap: 0.4rem;
    padding: 0.7rem 0.8rem; border: 1px solid var(--border); border-radius: 8px;
    background: var(--bg-subtle); color: var(--text);
    font-size: 0.85rem; text-align: left; cursor: pointer; text-decoration: none;
  }
  .sheet-btn:disabled { opacity: 0.4; }
  .sheet-btn:active { background: var(--accent-bg); }
  .sheet-account {
    display: flex; align-items: center; padding: 0.7rem 0.8rem;
    font-size: 0.85rem; font-weight: 600; color: var(--text-muted);
  }
  .sheet-close {
    width: 100%; margin-top: 0.4rem; padding: 0.8rem;
    border: none; border-radius: 8px; background: var(--accent); color: var(--accent-fg);
    font-size: 0.9rem; font-weight: 600; cursor: pointer;
  }

  /* Mobile responsive breakpoint: swap desktop layout for the minimal bar. */
  @media (max-width: 640px) {
    .toolbar { height: 44px; padding: 0 0.6rem; }
    .tb-desktop { display: none; }
    .tb-mobile { display: flex; }
  }
</style>

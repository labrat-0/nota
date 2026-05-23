<!-- src/routes/+page.svelte -->
<script lang="ts">
  import Toolbar from '$lib/components/Toolbar.svelte';
  import Pane from '$lib/components/Pane.svelte';
  import Sidebar from '$lib/components/Sidebar.svelte';
  import Editor from '$lib/components/Editor.svelte';
  import Preview from '$lib/components/Preview.svelte';
  import FocusBar from '$lib/components/FocusBar.svelte';
  import StatusBar from '$lib/components/StatusBar.svelte';
  import BottomTabBar from '$lib/components/BottomTabBar.svelte';
  import { layout } from '$lib/state/layout.svelte';
  import { focus } from '$lib/state/focus.svelte';
  import { files, ready } from '$lib/state/files.svelte';
  import { saveFile, saveFileAs } from '$lib/utils/fsa';
  import { convertDocxToMarkdown } from '$lib/utils/docx';
  import { auth } from '$lib/state/auth.svelte';
  import { syncAndReplace, pullFromRemote } from '$lib/utils/sync';
  import { onMount } from 'svelte';

  let isMobile = $state(false);
  let dragActive = $state(false);
  let dragDepth = 0;

  function checkMobile() {
    isMobile = window.innerWidth < 640;
  }

  // Reconcile with GitHub on load for signed-in, repo-scoped users. A fresh
  // device (untouched default workspace) pulls remote content; otherwise a full
  // push+pull merge runs. Failures (offline / server down) are swallowed so the
  // app still loads.
  async function autoSync() {
    await auth.init();
    if (!auth.user) return;
    if (!auth.user.has_repo_scope) {
      auth.setError('GitHub repo access not granted — sign out and sign in again to enable sync.');
      return;
    }
    await ready;
    try {
      if (files.isPristineDefault()) await pullFromRemote();
      else await syncAndReplace();
    } catch (err) {
      // Non-fatal to app load, but surface it so a failed pull is diagnosable
      // instead of silently doing nothing.
      console.error('Auto-sync failed:', err);
      auth.setError(err instanceof Error ? `Sync failed: ${err.message}` : 'Sync failed.');
    }
  }

  function handleDragEnter(e: DragEvent) {
    if (!e.dataTransfer?.types.includes('Files')) return;
    e.preventDefault();
    dragDepth++;
    dragActive = true;
  }

  function handleDragOver(e: DragEvent) {
    if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
  }

  function handleDragLeave() {
    dragDepth--;
    if (dragDepth <= 0) {
      dragDepth = 0;
      dragActive = false;
    }
  }

  async function handleDrop(e: DragEvent) {
    e.preventDefault();
    dragDepth = 0;
    dragActive = false;
    const dropped = Array.from(e.dataTransfer?.files ?? []);
    for (const file of dropped) {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.docx')) {
        const md = await convertDocxToMarkdown(file);
        files.addFile({ name: file.name.replace(/\.docx$/i, '.md'), content: md, handle: null, dirty: true });
      } else if (lower.endsWith('.md') || lower.endsWith('.markdown') || lower.endsWith('.txt') || file.type.startsWith('text/')) {
        files.addFile({ name: file.name, content: await file.text(), handle: null, dirty: true });
      }
    }
  }

  onMount(() => {
    const params = new URLSearchParams(window.location.search)
    const session = params.get('session')
    const token = params.get('token') // legacy redirect, kept for transition
    const errorParam = params.get('error')
    const cloud = params.get('cloud')
    const cloudProvider = params.get('provider')

    if (session || token || errorParam || cloud) {
      const url = new URL(window.location.href)
      for (const p of ['session', 'token', 'error', 'cloud', 'provider']) {
        url.searchParams.delete(p)
      }
      history.replaceState({}, '', url)
    }

    if (errorParam === 'auth_failed') {
      auth.setError('Sign in failed. Please try again.')
    }

    if (cloud === 'error' && cloudProvider) {
      auth.setError(`Could not link ${cloudProvider}. Please try again.`)
    }

    void (async () => {
      if (session) await auth.exchangeSession(session);
      else if (token) auth.setToken(token);
      autoSync();
    })();

    // Check mobile on mount
    checkMobile()
    window.addEventListener('resize', checkMobile)

    return () => {
      window.removeEventListener('resize', checkMobile)
    }
  })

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

<div
  class="app"
  class:focus-mode={focus.active}
  ondragenter={handleDragEnter}
  ondragover={handleDragOver}
  ondragleave={handleDragLeave}
  ondrop={handleDrop}
  role="application"
  aria-label="Nota editor"
>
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
          {#if !focus.active}<StatusBar />{/if}
        </div>
      {:else if layout.activePane === 'preview'}
        <Pane open={true} onToggle={() => {}} label="Preview" side="right" width="100%">
          <Preview />
        </Pane>
      {/if}
    {:else}
      <!-- Desktop: three panes -->
      <Pane open={layout.sidebarOpen} onToggle={layout.toggleSidebar} label="Files" side="left" width="180px" resizable>
        <Sidebar />
      </Pane>

      <div class="editor-pane">
        <Editor />
        {#if !focus.active}<StatusBar />{/if}
      </div>

      <Pane open={layout.previewOpen} onToggle={layout.togglePreview} label="Preview" side="right" width="45%" resizable>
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

  {#if dragActive}
    <div class="drop-overlay">
      <div class="drop-message">Drop <strong>.md</strong> or <strong>.docx</strong> to open</div>
    </div>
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
    padding-bottom: 50px;
  }

  .editor-pane {
    flex: 1;
    overflow: hidden;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }

  .editor-pane :global(.editor-wrap) {
    flex: 1;
    min-height: 0;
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

  .drop-overlay {
    position: fixed;
    inset: 0;
    z-index: 200;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.45);
    pointer-events: none;
  }

  .drop-message {
    padding: 1.5rem 2.5rem;
    border: 2px dashed var(--accent);
    border-radius: 10px;
    background: var(--bg-subtle);
    color: var(--text);
    font-size: 0.95rem;
  }

  .drop-message strong {
    color: var(--accent);
  }
</style>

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

  let isMobile = $state(false);

  function checkMobile() {
    isMobile = window.innerWidth < 640;
  }

  onMount(() => {
    const params = new URLSearchParams(window.location.search)
    const token = params.get('token')
    const errorParam = params.get('error')

    if (token || errorParam) {
      const url = new URL(window.location.href)
      url.searchParams.delete('token')
      url.searchParams.delete('error')
      history.replaceState({}, '', url)
    }

    if (token) {
      auth.setToken(token)
    }

    if (errorParam === 'auth_failed') {
      auth.setError('Sign in failed. Please try again.')
    }

    auth.init()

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
      <!-- Desktop: three panes -->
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
    padding-bottom: 50px;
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

<!-- src/routes/+page.svelte -->
<script lang="ts">
  import Toolbar from '$lib/components/Toolbar.svelte';
  import Pane from '$lib/components/Pane.svelte';
  import Sidebar from '$lib/components/Sidebar.svelte';
  import Editor from '$lib/components/Editor.svelte';
  import Preview from '$lib/components/Preview.svelte';
  import { layout } from '$lib/state/layout.svelte';
  import { files } from '$lib/state/files.svelte';
  import { saveFile, saveFileAs } from '$lib/utils/fsa';

  function handleKeydown(e: KeyboardEvent) {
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

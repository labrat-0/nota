<script lang="ts">
  import { theme } from '$lib/state/theme.svelte';
  import { files } from '$lib/state/files.svelte';
  import { focus } from '$lib/state/focus.svelte';
  import { auth } from '$lib/state/auth.svelte';
  import { convertDocxToMarkdown } from '$lib/utils/docx';
  import TemplateModal from '$lib/components/TemplateModal.svelte';
  import TableEditor from '$lib/components/TableEditor.svelte';

  let fileInput: HTMLInputElement;
  let showTemplates = $state(false);
  let showTableEditor = $state(false);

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

  async function handleDocxImport(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const md = await convertDocxToMarkdown(file);
    files.addFile({ name: file.name.replace(/\.docx$/i, '.md'), content: md, handle: null, dirty: true });
    fileInput.value = '';
  }
</script>

<header class="toolbar">
  <div class="toolbar-left">
    <span class="logo">nota</span>
    {#if files.activeFile}
      <span class="filename" class:dirty={files.activeFile.dirty}>
        {files.activeFile.name}{files.activeFile.dirty ? ' •' : ''}
      </span>
    {/if}
  </div>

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
    {#if auth.error}
      <span class="auth-error">{auth.error}</span>
    {/if}
    {#if auth.user}
      <span class="auth-login">{auth.user.login}</span>
      <button class="btn-secondary" onclick={() => auth.logout()}>Sign out</button>
    {:else}
      <a class="btn-secondary" href={auth.signInUrl}>Sign in with GitHub</a>
    {/if}
    <button class="btn-icon focus-btn" onclick={focus.enter} title="Focus mode (F11)" aria-label="Enter focus mode">
      ⊙
    </button>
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

  .toolbar-left, .toolbar-right {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }

  .logo {
    font-size: 0.9rem;
    font-weight: 700;
    letter-spacing: -0.03em;
    color: var(--accent);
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
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 5px;
    cursor: pointer;
    font-size: 0.9rem;
    line-height: 1;
    padding: 0.28rem 0.4rem;
    transition: background 0.12s, border-color 0.12s;
  }

  .btn-icon:hover {
    background: var(--accent-bg);
    border-color: var(--accent);
  }

  .focus-btn {
    font-size: 1rem;
  }

  .auth-login {
    font-size: 0.75rem;
    color: var(--text-muted);
  }

  .auth-error {
    font-size: 0.75rem;
    color: var(--danger, #e05252);
  }
</style>

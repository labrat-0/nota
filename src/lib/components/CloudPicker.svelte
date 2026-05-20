<!-- src/lib/components/CloudPicker.svelte -->
<!-- Provider-agnostic file picker. Lists markdown files in the user's
     connected provider and imports the chosen one as a new Nota doc. -->
<script lang="ts">
  import { files } from '$lib/state/files.svelte';
  import { type CloudProvider } from '$lib/state/auth.svelte';
  import {
    listFiles, downloadFile, CloudError,
    type CloudFile, PROVIDER_LABELS,
  } from '$lib/utils/cloud';

  interface Props {
    provider: CloudProvider;
    onClose: () => void;
  }

  let { provider, onClose }: Props = $props();

  type View = 'pick-repo' | 'pick-file';
  let view = $state<View>(provider === 'bitbucket' ? 'pick-repo' : 'pick-file');
  let loading = $state(true);
  let error = $state<string | null>(null);
  let cloudFiles = $state<CloudFile[]>([]);
  let repos = $state<string[]>([]);
  let chosenRepo = $state<string | null>(null);
  let branch = $state('main');
  let importingPath = $state<string | null>(null);

  async function loadList() {
    loading = true;
    error = null;
    try {
      const opts = provider === 'bitbucket' && chosenRepo
        ? { repo: chosenRepo, branch }
        : {};
      const res = await listFiles(provider, opts);
      if (res.repos) repos = res.repos;
      if (res.files) cloudFiles = res.files;
    } catch (err) {
      error = err instanceof CloudError ? err.message : 'Failed to list files';
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    loadList();
  });

  async function pickRepo(repo: string) {
    chosenRepo = repo;
    view = 'pick-file';
  }

  async function importFile(file: CloudFile) {
    importingPath = file.path;
    error = null;
    try {
      const opts = provider === 'bitbucket' && chosenRepo
        ? { repo: chosenRepo, branch }
        : {};
      const content = await downloadFile(provider, file.path, opts);
      files.addFile({ name: file.name, content, handle: null, dirty: false });
      onClose();
    } catch (err) {
      error = err instanceof CloudError ? err.message : 'Failed to download';
      importingPath = null;
    }
  }

  function handleOverlay(e: MouseEvent) {
    if (e.target === e.currentTarget) onClose();
  }
</script>

<div class="overlay" role="dialog" aria-modal="true" onclick={handleOverlay}>
  <div class="modal">
    <div class="modal-header">
      <span class="modal-title">Import from {PROVIDER_LABELS[provider]}</span>
      <button class="close-btn" onclick={onClose} aria-label="Close">✕</button>
    </div>

    <div class="modal-body">
      {#if loading}
        <p class="status">Loading…</p>
      {:else if error}
        <p class="error">{error}</p>
      {:else if view === 'pick-repo'}
        <p class="hint">Pick a Bitbucket repo to browse:</p>
        {#if repos.length === 0}
          <p class="status">No repositories found.</p>
        {:else}
          <ul class="list">
            {#each repos as r (r)}
              <li>
                <button class="row" onclick={() => pickRepo(r)}>{r}</button>
              </li>
            {/each}
          </ul>
          <label class="branch">
            Branch: <input bind:value={branch} class="branch-input" />
          </label>
        {/if}
      {:else if cloudFiles.length === 0}
        <p class="status">No markdown files found in {PROVIDER_LABELS[provider]}.</p>
      {:else}
        <ul class="list">
          {#each cloudFiles as file (file.path)}
            <li>
              <button
                class="row"
                onclick={() => importFile(file)}
                disabled={importingPath !== null}
              >
                <span class="row-name">{file.name}</span>
                {#if importingPath === file.path}
                  <span class="row-tag">…</span>
                {/if}
              </button>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.45);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 100;
  }
  .modal {
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 10px;
    width: 460px;
    max-width: 92vw;
    box-shadow: 0 12px 40px rgba(0,0,0,0.22);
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
  }
  .modal-title { font-size: 0.85rem; font-weight: 600; color: var(--text); }
  .close-btn {
    background: none; border: none; cursor: pointer;
    color: var(--text-muted); font-size: 0.9rem;
    padding: 0.15rem 0.35rem; border-radius: 4px; line-height: 1;
  }
  .close-btn:hover { background: var(--bg-surface); color: var(--text); }
  .modal-body { padding: 0.8rem 1rem; overflow-y: auto; }
  .status, .hint { font-size: 0.78rem; color: var(--text-muted); margin: 0.4rem 0; }
  .error {
    font-size: 0.78rem; color: var(--danger, #e05252);
    background: rgba(224, 82, 82, 0.08);
    border: 1px solid var(--danger, #e05252);
    border-radius: 5px; padding: 0.45rem 0.65rem; margin-bottom: 0.6rem;
  }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.25rem; }
  .row {
    display: flex; align-items: center; justify-content: space-between;
    width: 100%; padding: 0.5rem 0.7rem;
    border: 1px solid var(--border); border-radius: 5px;
    background: var(--bg-subtle); color: var(--text);
    font-size: 0.78rem; cursor: pointer; text-align: left;
  }
  .row:hover:not(:disabled) {
    background: var(--accent-bg);
    border-color: var(--accent);
    color: var(--accent);
  }
  .row:disabled { opacity: 0.4; cursor: not-allowed; }
  .row-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .row-tag { font-size: 0.7rem; color: var(--text-muted); }
  .branch {
    display: flex; align-items: center; gap: 0.4rem;
    margin-top: 0.7rem; font-size: 0.72rem; color: var(--text-muted);
  }
  .branch-input {
    flex: 1; padding: 0.3rem 0.5rem;
    border: 1px solid var(--border); border-radius: 4px;
    background: var(--bg-subtle); color: var(--text); font-size: 0.78rem;
  }
</style>

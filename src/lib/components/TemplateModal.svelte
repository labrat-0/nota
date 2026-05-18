<script lang="ts">
  import { templates } from '$lib/templates/index';
  import { files } from '$lib/state/files.svelte';

  interface Props {
    onClose: () => void;
  }

  let { onClose }: Props = $props();

  function templateIcon(id: string): string {
    const icons: Record<string, string> = {
      readme: '📦',
      blog: '✍️',
      spec: '📐',
      resume: '👤',
      meeting: '📋',
    };
    return icons[id] ?? '📄';
  }

  function apply(content: string, name: string) {
    files.addFile({ name: name + '.md', content, handle: null, dirty: true });
    onClose();
  }
</script>

<div class="overlay" role="dialog" aria-modal="true">
  <div class="modal">
    <div class="modal-header">
      <span class="modal-title">Templates</span>
      <button class="close-btn" onclick={onClose} aria-label="Close">✕</button>
    </div>
    <div class="template-grid">
      {#each templates as tpl (tpl.id)}
        <button class="template-card" onclick={() => apply(tpl.content, tpl.name)}>
          <span class="template-icon">{templateIcon(tpl.id)}</span>
          <span class="template-name">{tpl.name}</span>
        </button>
      {/each}
    </div>
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.4);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 100;
  }

  .modal {
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 8px;
    width: 420px;
    max-width: 90vw;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.18);
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.8rem 1rem;
    border-bottom: 1px solid var(--border);
  }

  .modal-title {
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--text);
  }

  .close-btn {
    background: none;
    border: none;
    cursor: pointer;
    color: var(--text-muted);
    font-size: 0.9rem;
    padding: 0.1rem 0.3rem;
    border-radius: 3px;
  }

  .close-btn:hover { background: var(--bg-surface); }

  .template-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.6rem;
    padding: 1rem;
  }

  .template-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.4rem;
    padding: 0.8rem 0.5rem;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg);
    cursor: pointer;
    transition: background 0.12s, border-color 0.12s;
  }

  .template-card:hover {
    background: var(--accent-bg);
    border-color: var(--accent);
  }

  .template-icon { font-size: 1.4rem; }

  .template-name {
    font-size: 0.7rem;
    color: var(--text-muted);
    font-weight: 500;
  }
</style>

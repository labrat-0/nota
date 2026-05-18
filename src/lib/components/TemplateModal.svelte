<script lang="ts">
  import { templates, CATEGORIES, type TemplateCategory } from '$lib/templates/index';
  import { files } from '$lib/state/files.svelte';

  interface Props {
    onClose: () => void;
  }

  let { onClose }: Props = $props();

  let activeCategory = $state<TemplateCategory>('writing');

  const filtered = $derived(templates.filter(t => t.category === activeCategory));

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

    <div class="tab-bar" role="tablist">
      {#each CATEGORIES as cat (cat.id)}
        <button
          class="tab"
          class:active={activeCategory === cat.id}
          role="tab"
          aria-selected={activeCategory === cat.id}
          onclick={() => activeCategory = cat.id}
        >
          <span class="tab-icon">{cat.icon}</span>
          <span class="tab-label">{cat.label}</span>
        </button>
      {/each}
    </div>

    <div class="template-grid">
      {#each filtered as tpl (tpl.id)}
        <button class="template-card" onclick={() => apply(tpl.content, tpl.name)}>
          <span class="template-icon">{tpl.icon}</span>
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
    width: 520px;
    max-width: 92vw;
    box-shadow: 0 12px 40px rgba(0, 0, 0, 0.22);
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
    flex-shrink: 0;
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
    padding: 0.15rem 0.35rem;
    border-radius: 4px;
    line-height: 1;
  }

  .close-btn:hover { background: var(--bg-surface); color: var(--text); }

  .tab-bar {
    display: flex;
    border-bottom: 1px solid var(--border);
    padding: 0 0.75rem;
    gap: 0;
    flex-shrink: 0;
  }

  .tab {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.5rem 0.75rem;
    border: none;
    background: none;
    cursor: pointer;
    font-size: 0.72rem;
    font-weight: 500;
    color: var(--text-muted);
    border-bottom: 2px solid transparent;
    margin-bottom: -1px;
    transition: color 0.12s, border-color 0.12s;
  }

  .tab:hover { color: var(--text); }

  .tab.active {
    color: var(--accent);
    border-bottom-color: var(--accent);
  }

  .tab-icon { font-size: 0.9rem; }
  .tab-label { font-size: 0.72rem; }

  .template-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.6rem;
    padding: 1rem;
    overflow-y: auto;
    flex: 1;
  }

  .template-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.4rem;
    padding: 0.8rem 0.5rem;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg-subtle);
    cursor: pointer;
    transition: background 0.12s, border-color 0.12s;
    min-height: 70px;
  }

  .template-card:hover {
    background: var(--accent-bg);
    border-color: var(--accent);
  }

  .template-icon { font-size: 1.4rem; }

  .template-name {
    font-size: 0.68rem;
    color: var(--text-muted);
    font-weight: 500;
    text-align: center;
    line-height: 1.3;
  }

  .template-card:hover .template-name { color: var(--accent); }
</style>

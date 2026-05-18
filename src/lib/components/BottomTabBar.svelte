<!-- src/lib/components/BottomTabBar.svelte -->
<script lang="ts">
  import { layout } from '$lib/state/layout.svelte';

  type TabType = 'files' | 'edit' | 'preview';

  const tabs: { id: TabType; label: string; icon: string }[] = [
    { id: 'files', label: 'Files', icon: '📁' },
    { id: 'edit', label: 'Edit', icon: '✏️' },
    { id: 'preview', label: 'Preview', icon: '👁️' },
  ];
</script>

<nav class="bottom-tab-bar" role="tablist">
  {#each tabs as tab (tab.id)}
    <button
      role="tab"
      aria-selected={layout.activePane === tab.id}
      class="tab"
      class:active={layout.activePane === tab.id}
      onclick={() => layout.setActivePane(tab.id)}
      title={tab.label}
    >
      <span class="tab-icon">{tab.icon}</span>
      <span class="tab-label">{tab.label}</span>
    </button>
  {/each}
</nav>

<style>
  .bottom-tab-bar {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    height: 50px;
    display: flex;
    border-top: 1px solid var(--border);
    background: var(--bg-subtle);
    z-index: 40;
  }

  .tab {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.2rem;
    border: none;
    background: none;
    color: var(--text-muted);
    cursor: pointer;
    font-size: 0.7rem;
    transition: color 0.12s, background 0.12s;
    padding: 0;
  }

  .tab:hover {
    background: var(--bg-surface);
  }

  .tab.active {
    color: var(--accent);
    background: var(--accent-bg);
  }

  .tab-icon {
    font-size: 1.2rem;
    line-height: 1;
  }

  .tab-label {
    font-weight: 500;
  }

  /* Ensure touch targets are at least 44px */
  @media (hover: none) {
    .tab {
      min-height: 44px;
      min-width: 44px;
    }
  }
</style>

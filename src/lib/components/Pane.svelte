<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    open: boolean;
    onToggle: () => void;
    label: string;
    side?: 'left' | 'right';
    width?: string;
    children: Snippet;
    header?: Snippet;
  }

  let { open, onToggle, label, side = 'left', width = '180px', children, header }: Props = $props();
</script>

<div
  class="pane"
  class:closed={!open}
  style:--pane-width={width}
  style:border-right={side === 'left' ? '1px solid var(--border)' : 'none'}
  style:border-left={side === 'right' ? '1px solid var(--border)' : 'none'}
>
  {#if open}
    <div class="pane-header">
      {#if header}{@render header()}{:else}
        <span class="pane-label">{label}</span>
      {/if}
      <button class="pane-toggle" onclick={onToggle} aria-label="Collapse {label}">✕</button>
    </div>
    <div class="pane-body">
      {@render children()}
    </div>
  {:else}
    <button
      class="pane-strip"
      onclick={onToggle}
      aria-label="Expand {label}"
      title="Expand {label}"
    >
      <span class="strip-label">{label}</span>
      <span class="strip-arrow">{side === 'left' ? '▶' : '◀'}</span>
    </button>
  {/if}
</div>

<style>
  .pane {
    display: flex;
    flex-direction: column;
    height: 100%;
    width: var(--pane-width);
    flex-shrink: 0;
    background: var(--bg-subtle);
    transition: width 0.15s ease;
  }

  .pane.closed {
    width: 24px;
    min-width: 24px;
  }

  .pane-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.4rem 0.7rem;
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
    background: var(--bg-subtle);
  }

  .pane-label {
    font-size: 0.65rem;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-muted);
  }

  .pane-toggle {
    background: none;
    border: none;
    cursor: pointer;
    color: var(--text-muted);
    font-size: 0.7rem;
    padding: 0;
    line-height: 1;
  }

  .pane-toggle:hover { color: var(--text); }

  .pane-body {
    flex: 1;
    overflow: auto;
  }

  .pane-strip {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    width: 24px;
    background: none;
    border: none;
    cursor: pointer;
    color: var(--text-faint);
    gap: 0.5rem;
    padding: 0;
  }

  .pane-strip:hover { background: var(--bg-surface); }

  .strip-label {
    writing-mode: vertical-rl;
    font-size: 0.55rem;
    font-weight: 600;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--text-faint);
  }

  .strip-arrow { font-size: 0.5rem; color: var(--text-faint); }
</style>

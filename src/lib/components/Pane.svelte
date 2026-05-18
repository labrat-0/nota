<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    open: boolean;
    onToggle: () => void;
    label: string;
    side?: 'left' | 'right';
    width?: string;
    resizable?: boolean;
    children: Snippet;
    header?: Snippet;
  }

  let { open, onToggle, label, side = 'left', width = '180px', resizable = false, children, header }: Props = $props();

  const STORAGE_KEY = `nota-pane-w-${label}`;

  let paneEl: HTMLDivElement;
  let customWidth = $state<string | null>(null);
  let dragging = $state(false);

  $effect(() => {
    if (resizable && typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) customWidth = saved;
    }
  });

  function startResize(e: PointerEvent) {
    e.preventDefault();
    dragging = true;
    const startX = e.clientX;
    const startW = paneEl.getBoundingClientRect().width;

    function onMove(ev: PointerEvent) {
      const delta = ev.clientX - startX;
      const raw = side === 'left' ? startW + delta : startW - delta;
      const clamped = Math.max(140, Math.min(window.innerWidth * 0.7, raw));
      customWidth = `${clamped}px`;
    }
    function onUp() {
      dragging = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (customWidth && typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, customWidth);
      }
    }
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }
</script>

<div
  class="pane"
  class:closed={!open}
  class:dragging
  bind:this={paneEl}
  style:--pane-width={customWidth ?? width}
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
    {#if resizable}
      <div
        class="resize-handle"
        class:right={side === 'left'}
        class:left={side === 'right'}
        onpointerdown={startResize}
        role="separator"
        aria-label="Resize {label} pane"
        aria-orientation="vertical"
      ></div>
    {/if}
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
    position: relative;
    display: flex;
    flex-direction: column;
    height: 100%;
    width: var(--pane-width);
    flex-shrink: 0;
    background: var(--bg-subtle);
    transition: width 0.15s ease;
  }

  .pane.dragging {
    transition: none;
    user-select: none;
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

  .resize-handle {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 6px;
    cursor: col-resize;
    z-index: 5;
  }

  .resize-handle.right { right: -3px; }
  .resize-handle.left { left: -3px; }

  .resize-handle:hover,
  .pane.dragging .resize-handle {
    background: var(--accent);
    opacity: 0.4;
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

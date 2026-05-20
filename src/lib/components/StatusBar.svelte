<!-- src/lib/components/StatusBar.svelte -->
<!-- Persistent status bar below the editor pane. Mirrors dillinger.io's
     footer: word/char count on the left, active keybinding scheme on the
     right. Each readout is toggleable via editorPrefs. -->
<script lang="ts">
  import { files } from '$lib/state/files.svelte';
  import { editorPrefs } from '$lib/state/editorPrefs.svelte';
  import { wordCount as wc, charCount as cc } from '$lib/utils/count';

  const text = $derived(files.activeFile?.content ?? '');
  const words = $derived(wc(text));
  const chars = $derived(cc(text));
  const keymapLabel = $derived(editorPrefs.keymap === 'vim' ? 'Vim' : 'Default');
</script>

<div class="status-bar" role="status" aria-label="Editor status">
  <div class="status-left">
    {#if editorPrefs.wordCount}
      <span class="metric">{words} words</span>
    {/if}
    {#if editorPrefs.wordCount && editorPrefs.charCount}
      <span class="sep">·</span>
    {/if}
    {#if editorPrefs.charCount}
      <span class="metric">{chars} characters</span>
    {/if}
  </div>
  <div class="status-right">
    <span class="keymap-label">{keymapLabel}</span>
  </div>
</div>

<style>
  .status-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 24px;
    padding: 0 0.8rem;
    border-top: 1px solid var(--border-subtle);
    background: var(--bg-subtle);
    font-size: 0.68rem;
    color: var(--text-muted);
    flex-shrink: 0;
  }

  .status-left, .status-right {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }

  .sep { color: var(--text-faint); }

  .keymap-label {
    text-transform: lowercase;
    letter-spacing: 0.02em;
  }
</style>

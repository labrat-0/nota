<script lang="ts">
  import { focus } from '$lib/state/focus.svelte';
  import { files } from '$lib/state/files.svelte';

  let goalInput = $state('');
  let showGoalInput = $state(false);

  const wordCount = $derived(() => {
    const content = files.activeFile?.content ?? '';
    return content.trim() ? content.trim().split(/\s+/).length : 0;
  });

  const progress = $derived(() => {
    if (!focus.wordGoal) return null;
    const pct = Math.min(100, Math.round((wordCount() / focus.wordGoal) * 100));
    return { pct, done: wordCount() >= focus.wordGoal };
  });

  function submitGoal() {
    const n = parseInt(goalInput, 10);
    focus.setGoal(isNaN(n) || n <= 0 ? 0 : n);
    showGoalInput = false;
    goalInput = '';
  }
</script>

<div class="focus-bar">
  <div class="focus-stats">
    <span class="word-count">{wordCount()} words</span>
    {#if progress()}
      <span class="goal-progress" class:done={progress()!.done}>
        / {focus.wordGoal} ({progress()!.pct}%)
      </span>
      {#if progress()!.pct > 0}
        <div class="progress-track">
          <div class="progress-fill" style="width:{progress()!.pct}%"></div>
        </div>
      {/if}
    {/if}
    {#if showGoalInput}
      <input
        class="goal-input"
        type="number"
        min="1"
        placeholder="word goal"
        bind:value={goalInput}
        onkeydown={(e) => { if (e.key === 'Enter') submitGoal(); if (e.key === 'Escape') showGoalInput = false; }}
        onblur={submitGoal}
      />
    {:else}
      <button class="goal-btn" onclick={() => showGoalInput = true}>
        {focus.wordGoal ? 'Edit goal' : 'Set goal'}
      </button>
    {/if}
  </div>

  <button class="exit-btn" onclick={focus.exit}>
    ⊠ Exit Focus
  </button>
</div>

<style>
  .focus-bar {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    height: 32px;
    background: var(--bg-surface);
    border-top: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 1rem;
    z-index: 50;
    font-size: 0.7rem;
  }

  .focus-stats {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }

  .word-count { color: var(--text-muted); }

  .goal-progress { color: var(--text-muted); }
  .goal-progress.done { color: var(--accent); font-weight: 600; }

  .progress-track {
    width: 80px;
    height: 4px;
    background: var(--border);
    border-radius: 2px;
    overflow: hidden;
  }

  .progress-fill {
    height: 100%;
    background: var(--accent);
    border-radius: 2px;
    transition: width 0.2s;
  }

  .goal-btn {
    font-size: 0.65rem;
    color: var(--text-faint);
    background: none;
    border: none;
    cursor: pointer;
    padding: 0;
    text-decoration: underline;
  }

  .goal-btn:hover { color: var(--text-muted); }

  .goal-input {
    width: 80px;
    font-size: 0.68rem;
    border: 1px solid var(--accent);
    border-radius: 3px;
    background: var(--bg);
    color: var(--text);
    padding: 0.1rem 0.3rem;
    outline: none;
  }

  .exit-btn {
    font-size: 0.7rem;
    background: none;
    border: 1px solid var(--border);
    border-radius: 4px;
    color: var(--text-muted);
    cursor: pointer;
    padding: 0.15rem 0.5rem;
  }

  .exit-btn:hover { background: var(--bg); color: var(--text); }
</style>

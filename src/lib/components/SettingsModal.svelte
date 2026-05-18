<script lang="ts">
  import { theme } from '$lib/state/theme.svelte';
  import { focus } from '$lib/state/focus.svelte';

  interface Props {
    onClose: () => void;
  }

  let { onClose }: Props = $props();

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') onClose();
  }

  function handleOverlayClick(e: MouseEvent) {
    if (e.target === e.currentTarget) onClose();
  }

  function handleGoalInput(e: Event) {
    const value = Number((e.currentTarget as HTMLInputElement).value);
    focus.setGoal(Number.isFinite(value) && value >= 0 ? value : 0);
  }
</script>

<svelte:window on:keydown={handleKeydown} />

<div
  class="overlay"
  role="dialog"
  aria-modal="true"
  aria-label="Settings"
  tabindex="-1"
  onclick={handleOverlayClick}
>
  <div class="modal">
    <div class="modal-header">
      <span class="modal-title">Settings</span>
      <button class="close-btn" onclick={onClose} aria-label="Close">✕</button>
    </div>

    <div class="modal-body">
      <section class="setting-section">
        <h3 class="section-title">Appearance</h3>
        <div class="setting-row">
          <label class="setting-label" for="dark-toggle">Dark mode</label>
          <button
            id="dark-toggle"
            class="toggle-btn"
            class:on={theme.dark}
            onclick={() => theme.toggle()}
            aria-pressed={theme.dark}
          >
            {theme.dark ? 'On' : 'Off'}
          </button>
        </div>
      </section>

      <section class="setting-section">
        <h3 class="section-title">Focus Mode</h3>
        <div class="setting-row">
          <label class="setting-label" for="word-goal">Daily word goal for focus mode</label>
          <input
            id="word-goal"
            class="number-input"
            type="number"
            min="0"
            step="50"
            value={focus.wordGoal}
            oninput={handleGoalInput}
          />
        </div>
      </section>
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
    width: 420px;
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

  .modal-body {
    padding: 1rem;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 1.2rem;
  }

  .setting-section {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }

  .section-title {
    margin: 0;
    font-size: 0.72rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-muted);
  }

  .setting-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }

  .setting-label {
    font-size: 0.78rem;
    color: var(--text);
  }

  .toggle-btn {
    border: 1px solid var(--border);
    border-radius: 5px;
    background: var(--bg-subtle);
    color: var(--text-muted);
    font-size: 0.72rem;
    font-weight: 500;
    padding: 0.3rem 0.7rem;
    cursor: pointer;
    transition: background 0.12s, border-color 0.12s, color 0.12s;
  }

  .toggle-btn:hover {
    border-color: var(--accent);
    color: var(--text);
  }

  .toggle-btn.on {
    background: var(--accent-bg);
    border-color: var(--accent);
    color: var(--accent);
  }

  .number-input {
    width: 90px;
    border: 1px solid var(--border);
    border-radius: 5px;
    background: var(--bg-subtle);
    color: var(--text);
    font-size: 0.78rem;
    padding: 0.3rem 0.5rem;
  }

  .number-input:focus {
    outline: none;
    border-color: var(--accent);
  }
</style>

<script lang="ts">
  import { theme } from '$lib/state/theme.svelte';
  import { focus } from '$lib/state/focus.svelte';
  import { aiconfig, type AIProvider } from '$lib/state/aiconfig.svelte';
  import { PROVIDERS } from '$lib/utils/ai';
  import { editorPrefs, type Keymap } from '$lib/state/editorPrefs.svelte';

  const TAB_SIZES = [2, 4, 8];

  function handleTabSize(e: Event) {
    const v = Number((e.currentTarget as HTMLSelectElement).value);
    editorPrefs.setTabSize(v);
  }

  function handleKeymap(e: Event) {
    editorPrefs.setKeymap((e.currentTarget as HTMLSelectElement).value as Keymap);
  }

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

  // --- AI provider settings (local draft, saved explicitly) ---
  const PROVIDER_ORDER: AIProvider[] = ['anthropic', 'openrouter', 'openai', 'custom'];

  let draftProvider = $state<AIProvider>(aiconfig.provider);
  let draftKey = $state(aiconfig.apiKey);
  let draftModel = $state(aiconfig.model || PROVIDERS[aiconfig.provider].defaultModel);
  let draftBaseUrl = $state(aiconfig.baseUrl);
  let aiSaved = $state(false);

  const providerInfo = $derived(PROVIDERS[draftProvider]);
  const savedKeyMask = $derived(
    aiconfig.apiKey
      ? `${aiconfig.apiKey.slice(0, 3)}…${aiconfig.apiKey.slice(-4)}`
      : null,
  );

  function handleProviderChange(e: Event) {
    const next = (e.currentTarget as HTMLSelectElement).value as AIProvider;
    draftProvider = next;
    // Reset model to the new provider's default.
    draftModel = PROVIDERS[next].defaultModel;
    aiSaved = false;
  }

  function saveAI() {
    aiconfig.set({
      provider: draftProvider,
      apiKey: draftKey.trim(),
      model: draftModel.trim(),
      baseUrl: draftProvider === 'custom' ? draftBaseUrl.trim() : '',
    });
    aiSaved = true;
  }

  function clearAI() {
    aiconfig.clear();
    draftProvider = aiconfig.provider;
    draftKey = '';
    draftModel = PROVIDERS[aiconfig.provider].defaultModel;
    draftBaseUrl = '';
    aiSaved = false;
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
          <label class="setting-label" for="dark-toggle">Night Mode</label>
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
        <h3 class="section-title">Editor</h3>

        <div class="setting-row">
          <label class="setting-label" for="auto-save">Auto Save</label>
          <button
            id="auto-save"
            class="toggle-btn on"
            disabled
            aria-pressed="true"
            title="Always on — every change persists immediately to local storage"
          >
            On
          </button>
        </div>

        <div class="setting-row">
          <label class="setting-label" for="word-count-toggle">Word Count</label>
          <button
            id="word-count-toggle"
            class="toggle-btn"
            class:on={editorPrefs.wordCount}
            onclick={() => editorPrefs.setWordCount(!editorPrefs.wordCount)}
            aria-pressed={editorPrefs.wordCount}
          >
            {editorPrefs.wordCount ? 'On' : 'Off'}
          </button>
        </div>

        <div class="setting-row">
          <label class="setting-label" for="char-count-toggle">Character Count</label>
          <button
            id="char-count-toggle"
            class="toggle-btn"
            class:on={editorPrefs.charCount}
            onclick={() => editorPrefs.setCharCount(!editorPrefs.charCount)}
            aria-pressed={editorPrefs.charCount}
          >
            {editorPrefs.charCount ? 'On' : 'Off'}
          </button>
        </div>

        <div class="setting-row">
          <label class="setting-label" for="scroll-sync-toggle">Scroll Sync</label>
          <button
            id="scroll-sync-toggle"
            class="toggle-btn"
            class:on={editorPrefs.scrollSync}
            onclick={() => editorPrefs.setScrollSync(!editorPrefs.scrollSync)}
            aria-pressed={editorPrefs.scrollSync}
          >
            {editorPrefs.scrollSync ? 'On' : 'Off'}
          </button>
        </div>

        <div class="setting-row">
          <label class="setting-label" for="tab-size">Tab Size</label>
          <select
            id="tab-size"
            class="text-input narrow"
            value={editorPrefs.tabSize}
            onchange={handleTabSize}
          >
            {#each TAB_SIZES as n (n)}
              <option value={n}>{n}</option>
            {/each}
          </select>
        </div>

        <div class="setting-row">
          <label class="setting-label" for="keybindings">Keybindings</label>
          <select
            id="keybindings"
            class="text-input narrow"
            value={editorPrefs.keymap}
            onchange={handleKeymap}
          >
            <option value="default">Default</option>
            <option value="vim">Vim</option>
          </select>
        </div>
      </section>

      <section class="setting-section">
        <h3 class="section-title">AI Provider</h3>

        <div class="setting-row">
          <label class="setting-label" for="ai-provider">Provider</label>
          <select
            id="ai-provider"
            class="text-input"
            value={draftProvider}
            onchange={handleProviderChange}
          >
            {#each PROVIDER_ORDER as p (p)}
              <option value={p}>{PROVIDERS[p].label}</option>
            {/each}
          </select>
        </div>

        <div class="setting-field">
          <label class="setting-label" for="ai-key">API key</label>
          <input
            id="ai-key"
            class="text-input wide"
            type="password"
            autocomplete="off"
            placeholder={savedKeyMask ?? 'Paste your API key'}
            bind:value={draftKey}
            oninput={() => (aiSaved = false)}
          />
          {#if savedKeyMask}
            <span class="field-hint">Saved key: {savedKeyMask}</span>
          {/if}
        </div>

        <div class="setting-field">
          <label class="setting-label" for="ai-model">Model</label>
          <input
            id="ai-model"
            class="text-input wide"
            type="text"
            bind:value={draftModel}
            oninput={() => (aiSaved = false)}
          />
        </div>

        {#if draftProvider === 'custom'}
          <div class="setting-field">
            <label class="setting-label" for="ai-base-url">Base URL</label>
            <input
              id="ai-base-url"
              class="text-input wide"
              type="text"
              placeholder="https://your-provider.example/v1"
              bind:value={draftBaseUrl}
              oninput={() => (aiSaved = false)}
            />
          </div>
        {/if}

        <span class="field-hint">
          {#if providerInfo.keyUrl}
            Get a key at <a
              class="hint-link"
              href={`https://${providerInfo.keyHint}`}
              target="_blank"
              rel="noopener noreferrer">{providerInfo.keyHint}</a
            >
          {:else}
            Enter the API key and base URL from {providerInfo.keyHint}.
          {/if}
        </span>

        <div class="ai-actions">
          <button class="toggle-btn" onclick={saveAI}>
            {aiSaved ? 'Saved ✓' : 'Save'}
          </button>
          <button class="toggle-btn" onclick={clearAI}>Clear</button>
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

  .toggle-btn:hover:not(:disabled) {
    border-color: var(--accent);
    color: var(--text);
  }

  .toggle-btn:disabled {
    cursor: not-allowed;
    opacity: 0.85;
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

  .setting-field {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
  }

  .text-input {
    border: 1px solid var(--border);
    border-radius: 5px;
    background: var(--bg-subtle);
    color: var(--text);
    font-size: 0.78rem;
    font-family: inherit;
    padding: 0.3rem 0.5rem;
  }

  .text-input.wide {
    width: 100%;
    box-sizing: border-box;
  }

  .text-input.narrow {
    width: 100px;
  }

  .text-input:focus {
    outline: none;
    border-color: var(--accent);
  }

  .field-hint {
    font-size: 0.68rem;
    color: var(--text-muted);
    line-height: 1.4;
  }

  .hint-link {
    color: var(--accent);
    text-decoration: none;
  }

  .hint-link:hover { text-decoration: underline; }

  .ai-actions {
    display: flex;
    gap: 0.5rem;
  }
</style>

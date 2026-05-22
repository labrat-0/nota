<script lang="ts">
  import { templates, CATEGORIES, type TemplateCategory, type Template } from '$lib/templates/index';
  import { files } from '$lib/state/files.svelte';
  import { auth } from '$lib/state/auth.svelte';
  import { aiconfig } from '$lib/state/aiconfig.svelte';
  import { generateFromTemplate, generateDocument, AIError } from '$lib/utils/ai';

  interface Props {
    onClose: () => void;
  }

  let { onClose }: Props = $props();

  // Top-level view: landing → scratch generation or template browser.
  type View = 'home' | 'scratch' | 'templates';
  let view = $state<View>('home');

  let activeCategory = $state<TemplateCategory>('writing');
  const filtered = $derived(templates.filter(t => t.category === activeCategory));

  // When a template is picked (within the 'templates' view), show its AI step.
  let selected = $state<Template | null>(null);
  let prompt = $state('');

  type AIState = 'idle' | 'loading' | 'error';
  let aiState = $state<AIState>('idle');
  let aiError = $state<string | null>(null);

  // AI gating: signed in → provider configured.
  type AIGate = 'signed-out' | 'not-configured' | 'ready';
  const aiGate = $derived<AIGate>(
    !auth.user
      ? 'signed-out'
      : !aiconfig.isConfigured
        ? 'not-configured'
        : 'ready',
  );

  function resetAI() {
    prompt = '';
    aiState = 'idle';
    aiError = null;
  }

  function goHome() {
    view = 'home';
    selected = null;
    resetAI();
  }

  function pick(tpl: Template) {
    selected = tpl;
    resetAI();
  }

  function backToGrid() {
    selected = null;
    resetAI();
  }

  function docName(p: string): string {
    const clean = p.trim().split(/\s+/).slice(0, 6).join(' ').replace(/[^\w\s-]/g, '').trim();
    return clean || 'Untitled';
  }

  function apply(content: string, name: string) {
    files.addFile({ name: name + '.md', content, handle: null, dirty: true });
    onClose();
  }

  // AI fill for a selected template.
  async function generate() {
    if (!selected || !prompt.trim() || aiState === 'loading' || aiGate !== 'ready') return;
    aiState = 'loading';
    aiError = null;
    try {
      const content = await generateFromTemplate(selected.content, prompt.trim());
      files.addFile({ name: selected.name + '.md', content, handle: null, dirty: true });
      onClose();
    } catch (err) {
      aiState = 'error';
      aiError = err instanceof AIError ? err.message : 'AI generation failed';
    }
  }

  // AI generation from scratch — no template scaffold.
  async function generateScratch() {
    if (!prompt.trim() || aiState === 'loading' || aiGate !== 'ready') return;
    aiState = 'loading';
    aiError = null;
    try {
      const content = await generateDocument(prompt.trim());
      files.addFile({ name: docName(prompt) + '.md', content, handle: null, dirty: true });
      onClose();
    } catch (err) {
      aiState = 'error';
      aiError = err instanceof AIError ? err.message : 'AI generation failed';
    }
  }

  const title = $derived(
    view === 'scratch'
      ? 'Generate from scratch'
      : selected
        ? 'Use Template'
        : view === 'templates'
          ? 'Templates'
          : 'AI',
  );
</script>

<div class="overlay" role="dialog" aria-modal="true">
  <div class="modal">
    <div class="modal-header">
      <span class="modal-title">{title}</span>
      <button class="close-btn" onclick={onClose} aria-label="Close">✕</button>
    </div>

    {#if view === 'home'}
      <div class="home-grid">
        <button class="home-card" onclick={() => { view = 'scratch'; resetAI(); }}>
          <span class="home-icon">✨</span>
          <span class="home-name">Generate from scratch</span>
          <span class="home-desc">Describe a document, let AI write it</span>
        </button>
        <button class="home-card" onclick={() => { view = 'templates'; }}>
          <span class="home-icon">📄</span>
          <span class="home-name">Browse templates</span>
          <span class="home-desc">Start from a template, blank or AI-filled</span>
        </button>
      </div>
    {:else if view === 'scratch'}
      <div class="ai-step">
        <button class="back-btn" onclick={goHome}>← Back</button>

        <textarea
          class="ai-prompt"
          bind:value={prompt}
          rows="4"
          placeholder="Describe the document you want… (e.g. a project README for a Rust CLI tool)"
          disabled={aiState === 'loading'}
        ></textarea>

        {#if aiGate === 'signed-out'}
          <p class="ai-notice">
            <a href={auth.signInUrl} class="ai-link">Sign in with GitHub</a> to use AI
          </p>
        {:else if aiGate === 'not-configured'}
          <p class="ai-notice">Set up an AI provider in Settings</p>
        {/if}
        {#if aiError}
          <p class="ai-error-msg">{aiError}</p>
        {/if}

        <div class="ai-actions">
          <button
            class="btn-ai"
            onclick={generateScratch}
            disabled={aiGate !== 'ready' || !prompt.trim() || aiState === 'loading'}
          >
            {#if aiState === 'loading'}
              <span class="spinner" aria-hidden="true"></span> Generating…
            {:else}
              Generate with AI
            {/if}
          </button>
        </div>
      </div>
    {:else if !selected}
      <button class="back-btn back-pad" onclick={goHome}>← Back</button>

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
          <button class="template-card" onclick={() => pick(tpl)}>
            <span class="template-icon">{tpl.icon}</span>
            <span class="template-name">{tpl.name}</span>
          </button>
        {/each}
      </div>
    {:else}
      <div class="ai-step">
        <button class="back-btn" onclick={backToGrid}>← Back</button>

        <div class="selected-head">
          <span class="selected-icon">{selected.icon}</span>
          <span class="selected-name">{selected.name}</span>
        </div>

        <textarea
          class="ai-prompt"
          bind:value={prompt}
          rows="3"
          placeholder="Describe what you want… (e.g. blog post about Rust async)"
          disabled={aiState === 'loading'}
        ></textarea>

        {#if aiGate === 'signed-out'}
          <p class="ai-notice">
            <a href={auth.signInUrl} class="ai-link">Sign in with GitHub</a> to use AI
          </p>
        {:else if aiGate === 'not-configured'}
          <p class="ai-notice">Set up an AI provider in Settings</p>
        {/if}
        {#if aiError}
          <p class="ai-error-msg">{aiError}</p>
        {/if}

        <div class="ai-actions">
          <button
            class="btn-ai"
            onclick={generate}
            disabled={aiGate !== 'ready' || !prompt.trim() || aiState === 'loading'}
          >
            {#if aiState === 'loading'}
              <span class="spinner" aria-hidden="true"></span> Generating…
            {:else}
              Generate with AI
            {/if}
          </button>
          <button
            class="btn-blank"
            onclick={() => apply(selected!.content, selected!.name)}
            disabled={aiState === 'loading'}
          >
            Insert blank
          </button>
        </div>
      </div>
    {/if}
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

  .home-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 0.6rem;
    padding: 1rem;
  }

  .home-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.4rem;
    padding: 1.4rem 0.9rem;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg-subtle);
    cursor: pointer;
    transition: background 0.12s, border-color 0.12s;
    text-align: center;
  }

  .home-card:hover {
    background: var(--accent-bg);
    border-color: var(--accent);
  }

  .home-icon { font-size: 1.7rem; }

  .home-name {
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--text);
  }

  .home-card:hover .home-name { color: var(--accent); }

  .home-desc {
    font-size: 0.68rem;
    color: var(--text-muted);
    line-height: 1.3;
  }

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

  .ai-step {
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
    padding: 1rem;
  }

  .back-btn {
    align-self: flex-start;
    background: none;
    border: none;
    cursor: pointer;
    color: var(--text-muted);
    font-size: 0.72rem;
    padding: 0.1rem 0.2rem;
    border-radius: 4px;
  }

  .back-btn:hover { color: var(--accent); }

  .back-pad { margin: 0.7rem 0 0 1rem; }

  .selected-head {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .selected-icon { font-size: 1.4rem; }

  .selected-name {
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--text);
  }

  .ai-prompt {
    width: 100%;
    box-sizing: border-box;
    resize: vertical;
    font-family: inherit;
    font-size: 0.78rem;
    padding: 0.55rem 0.65rem;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg-subtle);
    color: var(--text);
  }

  .ai-prompt:focus {
    outline: none;
    border-color: var(--accent);
  }

  .ai-prompt:disabled { opacity: 0.6; }

  .ai-notice {
    margin: 0;
    font-size: 0.72rem;
    color: var(--text-muted);
  }

  .ai-link {
    color: var(--accent);
    text-decoration: none;
  }

  .ai-link:hover { text-decoration: underline; }

  .ai-error-msg {
    margin: 0;
    font-size: 0.72rem;
    color: var(--danger, #e05252);
  }

  .ai-actions {
    display: flex;
    gap: 0.5rem;
  }

  .btn-ai, .btn-blank {
    font-size: 0.75rem;
    font-weight: 500;
    padding: 0.4rem 0.8rem;
    border-radius: 5px;
    cursor: pointer;
    transition: background 0.12s, border-color 0.12s, color 0.12s;
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }

  .btn-ai {
    border: 1px solid var(--accent);
    background: var(--accent);
    color: var(--accent-fg);
  }

  .btn-ai:hover:not(:disabled) { opacity: 0.9; }

  .btn-blank {
    border: 1px solid var(--border);
    background: var(--bg-surface);
    color: var(--text);
  }

  .btn-blank:hover:not(:disabled) {
    background: var(--accent-bg);
    border-color: var(--accent);
    color: var(--accent);
  }

  .btn-ai:disabled, .btn-blank:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .spinner {
    width: 11px;
    height: 11px;
    border: 2px solid color-mix(in srgb, var(--accent-fg) 40%, transparent);
    border-top-color: var(--accent-fg);
    border-radius: 50%;
    animation: spin 0.6s linear infinite;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }
</style>

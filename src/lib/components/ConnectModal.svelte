<!-- src/lib/components/ConnectModal.svelte -->
<!-- Connect / disconnect cloud services in one place: GitHub + the OAuth
     providers. Linking and import/save live in the toolbar menus; this modal
     is only about account connections. -->
<script lang="ts">
  import { auth, type CloudProvider } from '$lib/state/auth.svelte';
  import {
    beginLink, unlink, CloudError,
    CLOUD_PROVIDERS, PROVIDER_LABELS, PROVIDER_ICONS,
  } from '$lib/utils/cloud';

  interface Props { onClose: () => void; }
  let { onClose }: Props = $props();

  let err = $state<{ provider: CloudProvider; message: string } | null>(null);

  const isLinked = (p: CloudProvider) => !!auth.user?.connected?.[p];

  async function link(provider: CloudProvider) {
    err = null;
    try {
      window.location.href = await beginLink(provider);
    } catch (e) {
      err = { provider, message: e instanceof CloudError ? e.message : 'Could not start link flow' };
    }
  }

  async function disconnect(provider: CloudProvider) {
    if (!confirm(`Disconnect ${PROVIDER_LABELS[provider]}?`)) return;
    try {
      await unlink(provider);
      if (auth.user) auth.user.connected[provider] = false;
    } catch (e) {
      err = { provider, message: e instanceof CloudError ? e.message : 'Disconnect failed' };
    }
  }
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') onClose(); }} />

<div class="overlay" role="presentation" onclick={onClose}>
  <div class="modal" role="dialog" aria-modal="true" aria-label="Connect services" tabindex="-1" onclick={(e) => e.stopPropagation()}>
    <header class="modal-head">
      <h2>Connect services</h2>
      <button class="close" onclick={onClose} aria-label="Close">✕</button>
    </header>

    <div class="rows">
      <div class="row">
        <span class="icon">⎇</span>
        <span class="name">GitHub</span>
        {#if auth.user}
          <span class="badge linked">Linked</span>
        {:else}
          <a class="link" href={auth.signInUrl}>Link</a>
        {/if}
      </div>

      {#each CLOUD_PROVIDERS as p (p)}
        <div class="row">
          <span class="icon">{PROVIDER_ICONS[p]}</span>
          <span class="name">{PROVIDER_LABELS[p]}</span>
          {#if !auth.user}
            <span class="hint">sign in with GitHub first</span>
          {:else if isLinked(p)}
            <span class="badge linked">Linked</span>
            <button class="tiny" onclick={() => disconnect(p)} title="Disconnect">✕</button>
          {:else}
            <button class="link link-btn" onclick={() => link(p)}>Link</button>
          {/if}
        </div>
      {/each}
    </div>

    {#if err}
      <div class="inline-err">{PROVIDER_LABELS[err.provider]}: {err.message}</div>
    {/if}
  </div>
</div>

<style>
  .overlay {
    position: fixed; inset: 0; z-index: 130;
    background: rgba(0,0,0,0.5);
    display: flex; align-items: center; justify-content: center;
    padding: 1rem;
  }
  .modal {
    width: 100%; max-width: 380px;
    background: var(--bg-surface); border: 1px solid var(--border);
    border-radius: 10px; box-shadow: 0 8px 32px rgba(0,0,0,0.3);
    overflow: hidden;
  }
  .modal-head {
    display: flex; align-items: center; justify-content: space-between;
    padding: 0.8rem 1rem; border-bottom: 1px solid var(--border);
  }
  .modal-head h2 { margin: 0; font-size: 0.9rem; font-weight: 600; color: var(--text); }
  .close {
    background: none; border: none; cursor: pointer;
    color: var(--text-muted); font-size: 0.85rem; padding: 0.2rem;
  }
  .close:hover { color: var(--text); }
  .rows { display: flex; flex-direction: column; padding: 0.5rem; }
  .row {
    display: flex; align-items: center; gap: 0.5rem;
    padding: 0.45rem 0.5rem; border-radius: 5px;
  }
  .row:hover { background: var(--bg-subtle); }
  .icon { width: 1.2rem; text-align: center; color: var(--text-muted); }
  .name { flex: 1; font-size: 0.8rem; color: var(--text); }
  .badge {
    font-size: 0.6rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em;
    color: var(--text-muted); background: var(--bg-subtle);
    border: 1px solid var(--border); padding: 0.05rem 0.35rem; border-radius: 3px;
  }
  .badge.linked { color: var(--accent); border-color: var(--accent); background: var(--accent-bg); }
  .link { color: var(--accent); text-decoration: none; font-size: 0.75rem; font-weight: 500; }
  .link:hover { text-decoration: underline; }
  .link-btn { background: none; border: none; padding: 0; cursor: pointer; font-family: inherit; }
  .hint { font-size: 0.65rem; color: var(--text-faint); font-style: italic; }
  .tiny {
    background: none; border: none; cursor: pointer;
    color: var(--text-faint); font-size: 0.7rem; padding: 0 0.2rem;
  }
  .tiny:hover { color: var(--danger, #e05252); }
  .inline-err { font-size: 0.7rem; color: var(--danger, #e05252); padding: 0.2rem 1rem 0.6rem; }
</style>

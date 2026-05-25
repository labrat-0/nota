<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { marked } from 'marked';
  import DOMPurify from 'dompurify';
  import { browser } from '$app/environment';
  import { files } from '$lib/state/files.svelte';
  import { editorPrefs } from '$lib/state/editorPrefs.svelte';
  import { scrollBus } from '$lib/utils/scrollBus';
  import { wordCount as wc, charCount as cc } from '$lib/utils/count';

  marked.use({ async: false });

  let body: HTMLDivElement;
  let suppressEmit = false;
  let unsub: (() => void) | null = null;

  // Sanitize the rendered HTML: note content can carry raw HTML (paste, .docx,
  // GitHub sync) which {@html} would otherwise execute. DOMPurify keeps safe
  // markup (incl. base64 data: images) and strips scripts / event handlers.
  let html = $derived(
    files.activeFile?.content
      ? (() => {
          const rendered = marked.parse(files.activeFile.content) as string;
          // DOMPurify needs a DOM; only runs in the browser. SSR/prerender only
          // ever renders the trusted default welcome doc.
          return browser ? DOMPurify.sanitize(rendered) : rendered;
        })()
      : '<p class="preview-placeholder">Nothing to preview yet.</p>'
  );

  let wordCount = $derived(wc(files.activeFile?.content ?? ''));
  let charCount = $derived(cc(files.activeFile?.content ?? ''));

  function onScroll() {
    if (!editorPrefs.scrollSync) return;
    if (suppressEmit) { suppressEmit = false; return; }
    const max = body.scrollHeight - body.clientHeight;
    if (max <= 0) return;
    scrollBus.publish('preview', body.scrollTop / max);
  }

  onMount(() => {
    body.addEventListener('scroll', onScroll, { passive: true });
    unsub = scrollBus.subscribe((ratio, source) => {
      if (source === 'preview') return;
      if (!editorPrefs.scrollSync) return;
      const max = body.scrollHeight - body.clientHeight;
      if (max <= 0) return;
      suppressEmit = true;
      body.scrollTop = ratio * max;
    });
  });

  onDestroy(() => {
    body?.removeEventListener('scroll', onScroll);
    unsub?.();
  });
</script>

<div class="preview">
  <div bind:this={body} class="preview-body prose" role="document">
    {@html html}
  </div>
  <div class="preview-footer">
    <span>{wordCount} words · {charCount} chars</span>
  </div>
</div>

<style>
  .preview {
    display: flex;
    flex-direction: column;
    height: 100%;
    background: var(--bg-subtle);
  }

  .preview-body {
    flex: 1;
    overflow-y: auto;
    padding: 1rem 1.2rem;
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 0.9rem;
    line-height: 1.7;
    color: var(--text);
  }

  .preview-footer {
    padding: 0.3rem 0.7rem;
    border-top: 1px solid var(--border-subtle);
    font-size: 0.65rem;
    color: var(--text-faint);
    flex-shrink: 0;
  }

  .prose :global(.preview-placeholder) {
    color: var(--text-faint);
    font-size: 0.85rem;
  }

  /* Prose styles */
  .prose :global(h1) { font-size: 1.5rem; font-weight: 700; margin: 0.5rem 0 0.75rem; font-family: system-ui, sans-serif; }
  .prose :global(h2) { font-size: 1.2rem; font-weight: 600; margin: 1rem 0 0.5rem; font-family: system-ui, sans-serif; }
  .prose :global(h3) { font-size: 1rem; font-weight: 600; margin: 0.8rem 0 0.4rem; font-family: system-ui, sans-serif; }
  .prose :global(p) { margin-bottom: 0.75rem; }
  .prose :global(ul), .prose :global(ol) { padding-left: 1.4rem; margin-bottom: 0.75rem; }
  .prose :global(li) { margin-bottom: 0.2rem; }
  .prose :global(code) { font-family: monospace; font-size: 0.82em; background: var(--code-bg); padding: 0.1em 0.3em; border-radius: 3px; color: var(--code-text); }
  .prose :global(pre) { background: var(--code-bg); border-radius: 6px; padding: 0.8rem 1rem; margin-bottom: 0.75rem; overflow-x: auto; }
  .prose :global(pre code) { background: none; padding: 0; font-size: 0.82rem; color: var(--text); }
  .prose :global(blockquote) { border-left: 3px solid var(--border); padding-left: 0.8rem; color: var(--text-muted); font-style: italic; margin-bottom: 0.75rem; }
  .prose :global(a) { color: var(--accent); }
  .prose :global(hr) { border: none; border-top: 1px solid var(--border); margin: 1rem 0; }
  .prose :global(img) { max-width: 100%; height: auto; border-radius: 4px; }

  /* GFM tables */
  .prose :global(table) { border-collapse: collapse; width: auto; max-width: 100%; margin-bottom: 0.75rem; font-family: system-ui, sans-serif; font-size: 0.82rem; display: block; overflow-x: auto; }
  .prose :global(th), .prose :global(td) { border: 1px solid var(--border); padding: 0.4rem 0.6rem; text-align: left; vertical-align: top; }
  .prose :global(th) { background: var(--bg-subtle); font-weight: 600; }
  .prose :global(tbody tr:nth-child(even) td) { background: var(--bg-subtle); }

  /* GFM task lists */
  .prose :global(li:has(> input[type="checkbox"])) { list-style: none; margin-left: -1.1rem; }
  .prose :global(li > input[type="checkbox"]) { margin-right: 0.4rem; vertical-align: middle; }
</style>

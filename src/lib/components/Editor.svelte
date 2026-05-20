<!-- src/lib/components/Editor.svelte -->
<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { EditorView, keymap, lineNumbers, highlightActiveLine } from '@codemirror/view';
  import { EditorState, Compartment } from '@codemirror/state';
  import { markdown } from '@codemirror/lang-markdown';
  import { defaultKeymap, historyKeymap, history } from '@codemirror/commands';
  import { vim } from '@replit/codemirror-vim';
  import { files } from '$lib/state/files.svelte';
  import { editorBus } from '$lib/state/editor-bus.svelte';
  import { editorPrefs } from '$lib/state/editorPrefs.svelte';
  import { scrollBus } from '$lib/utils/scrollBus';

  let container: HTMLDivElement;
  let view: EditorView;
  let ignoreNextUpdate = false;

  // Compartments let us reconfigure keymap / tab size at runtime when the
  // user changes prefs, without rebuilding the whole EditorState.
  const keymapCompartment = new Compartment();
  const tabSizeCompartment = new Compartment();

  const editorTheme = EditorView.theme({
    '&': { background: 'var(--bg)', color: 'var(--text)', height: '100%' },
    '.cm-scroller': { fontFamily: "'JetBrains Mono', 'Fira Code', monospace", fontSize: '0.82rem', lineHeight: '1.7', overflow: 'auto' },
    '.cm-content': { padding: '1rem' },
    '.cm-line': { paddingLeft: '0' },
    '.cm-activeLine': { background: 'var(--bg-surface)' },
    '.cm-cursor': { borderLeftColor: 'var(--accent)' },
    '.cm-gutters': { background: 'var(--bg)', color: 'var(--text-faint)', border: 'none' },
    '.cm-lineNumbers .cm-gutterElement': { color: 'var(--text-faint)' },
    '.cm-activeLineGutter': { background: 'var(--bg-surface)', color: 'var(--text-muted)' },
  });

  function keymapExtension(scheme: 'default' | 'vim') {
    // Vim must come before the standard keymap so its bindings win in
    // normal/visual mode; defaultKeymap still applies in insert mode.
    if (scheme === 'vim') {
      return [vim(), keymap.of([...defaultKeymap, ...historyKeymap])];
    }
    return keymap.of([...defaultKeymap, ...historyKeymap]);
  }

  let scrollUnsub: (() => void) | null = null;
  let scrollEl: HTMLElement | null = null;
  let suppressEmit = false;

  function onScroll() {
    if (!editorPrefs.scrollSync) return;
    if (suppressEmit) { suppressEmit = false; return; }
    if (!scrollEl) return;
    const max = scrollEl.scrollHeight - scrollEl.clientHeight;
    if (max <= 0) return;
    scrollBus.publish('editor', scrollEl.scrollTop / max);
  }

  onMount(() => {
    view = new EditorView({
      state: EditorState.create({
        doc: files.activeFile?.content ?? '',
        extensions: [
          history(),
          markdown(),
          lineNumbers(),
          highlightActiveLine(),
          keymapCompartment.of(keymapExtension(editorPrefs.keymap)),
          tabSizeCompartment.of(EditorState.tabSize.of(editorPrefs.tabSize)),
          editorTheme,
          EditorView.updateListener.of((update) => {
            if (update.docChanged && !ignoreNextUpdate) {
              files.updateContent(update.state.doc.toString());
            }
          }),
          EditorView.lineWrapping,
        ],
      }),
      parent: container,
    });

    scrollEl = container.querySelector('.cm-scroller');
    scrollEl?.addEventListener('scroll', onScroll, { passive: true });

    scrollUnsub = scrollBus.subscribe((ratio, source) => {
      if (source === 'editor') return;
      if (!editorPrefs.scrollSync) return;
      if (!scrollEl) return;
      const max = scrollEl.scrollHeight - scrollEl.clientHeight;
      if (max <= 0) return;
      suppressEmit = true;
      scrollEl.scrollTop = ratio * max;
    });
  });

  onDestroy(() => {
    scrollEl?.removeEventListener('scroll', onScroll);
    scrollUnsub?.();
    view?.destroy();
  });

  // Reconfigure keymap when the user toggles Default ↔ Vim.
  $effect(() => {
    const scheme = editorPrefs.keymap;
    if (!view) return;
    view.dispatch({
      effects: keymapCompartment.reconfigure(keymapExtension(scheme)),
    });
  });

  // Reconfigure tab size when the user changes it.
  $effect(() => {
    const size = editorPrefs.tabSize;
    if (!view) return;
    view.dispatch({
      effects: tabSizeCompartment.reconfigure(EditorState.tabSize.of(size)),
    });
  });

  // Sync external content changes into editor (file switch, DOCX import)
  $effect(() => {
    const content = files.activeFile?.content ?? '';
    if (view && view.state.doc.toString() !== content) {
      ignoreNextUpdate = true;
      try {
        view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: content } });
      } finally {
        ignoreNextUpdate = false;
      }
    }
  });

  // Insert programmatic text at cursor (templates, AI completions, etc.)
  $effect(() => {
    const text = editorBus.pending;
    if (text !== null && view) {
      editorBus.consume();
      const { from, to } = view.state.selection.main;
      view.dispatch({
        changes: { from, to, insert: text },
        selection: { anchor: from + text.length },
      });
    }
  });
</script>

<div class="editor-wrap">
  <div bind:this={container} class="editor-mount"></div>
</div>

<style>
  .editor-wrap {
    height: 100%;
    background: var(--bg);
    display: flex;
    flex-direction: column;
  }

  .editor-mount {
    flex: 1;
    overflow: hidden;
  }

  .editor-mount :global(.cm-editor) {
    height: 100%;
    outline: none;
  }

  .editor-mount :global(.cm-scroller) {
    height: 100%;
  }
</style>

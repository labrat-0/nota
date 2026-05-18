<!-- src/lib/components/Editor.svelte -->
<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { EditorView, keymap, lineNumbers, highlightActiveLine } from '@codemirror/view';
  import { EditorState } from '@codemirror/state';
  import { markdown } from '@codemirror/lang-markdown';
  import { defaultKeymap, historyKeymap, history } from '@codemirror/commands';
  import { files } from '$lib/state/files.svelte';
  import { editorBus } from '$lib/state/editor-bus.svelte';

  let container: HTMLDivElement;
  let view: EditorView;
  let ignoreNextUpdate = false;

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

  onMount(() => {
    view = new EditorView({
      state: EditorState.create({
        doc: files.activeFile?.content ?? '',
        extensions: [
          history(),
          markdown(),
          lineNumbers(),
          highlightActiveLine(),
          keymap.of([...defaultKeymap, ...historyKeymap]),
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
  });

  onDestroy(() => view?.destroy());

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

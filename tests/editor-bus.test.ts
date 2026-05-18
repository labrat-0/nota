import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('editorBus', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('starts with no pending text', async () => {
    const { editorBus } = await import('$lib/state/editor-bus.svelte');
    expect(editorBus.pending).toBeNull();
  });

  it('insert sets pending', async () => {
    const { editorBus } = await import('$lib/state/editor-bus.svelte');
    editorBus.insert('hello');
    expect(editorBus.pending).toBe('hello');
  });

  it('consume returns text and clears pending', async () => {
    const { editorBus } = await import('$lib/state/editor-bus.svelte');
    editorBus.insert('hello');
    const result = editorBus.consume();
    expect(result).toBe('hello');
    expect(editorBus.pending).toBeNull();
  });

  it('consume returns null when nothing pending', async () => {
    const { editorBus } = await import('$lib/state/editor-bus.svelte');
    expect(editorBus.consume()).toBeNull();
  });
});

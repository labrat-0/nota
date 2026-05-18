import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('files state', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('starts with one untitled file', async () => {
    const { files } = await import('$lib/state/files.svelte');
    expect(files.list.length).toBe(1);
    expect(files.list[0].name).toBe('untitled.md');
    expect(files.activeId).toBe(files.list[0].id);
  });

  it('newFile adds a file and makes it active', async () => {
    const { files } = await import('$lib/state/files.svelte');
    const before = files.list.length;
    files.newFile();
    expect(files.list.length).toBe(before + 1);
    const newest = files.list[files.list.length - 1];
    expect(files.activeId).toBe(newest.id);
  });

  it('setActive switches active file', async () => {
    const { files } = await import('$lib/state/files.svelte');
    files.newFile();
    const first = files.list[0];
    files.setActive(first.id);
    expect(files.activeId).toBe(first.id);
  });

  it('updateContent mutates active file content', async () => {
    const { files } = await import('$lib/state/files.svelte');
    files.setActive(files.list[0].id);
    files.updateContent('# Hello');
    expect(files.activeFile?.content).toBe('# Hello');
  });

  it('updateContent sets updatedAt to current timestamp', async () => {
    vi.resetModules()
    const { files } = await import('../src/lib/state/files.svelte')
    const before = Date.now()
    files.updateContent('hello')
    const after = Date.now()
    const active = files.activeFile!
    expect(active.updatedAt).toBeGreaterThanOrEqual(before)
    expect(active.updatedAt).toBeLessThanOrEqual(after)
  });
});

import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('files state', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('starts with one welcome file on a clean install', async () => {
    localStorage.clear();
    vi.resetModules();
    const { files } = await import('$lib/state/files.svelte');
    expect(files.list.length).toBe(1);
    expect(files.list[0].name).toBe('welcome.md');
    expect(files.list[0].content.length).toBeGreaterThan(0);
    expect(files.activeId).toBe(files.list[0].id);
  });

  it('isPristineDefault is true on a clean install, false after edits', async () => {
    localStorage.clear();
    vi.resetModules();
    const { files } = await import('$lib/state/files.svelte');
    expect(files.isPristineDefault()).toBe(true);
    files.updateContent('# changed');
    expect(files.isPristineDefault()).toBe(false);
  });

  it('isPristineDefault is false with more than one file', async () => {
    localStorage.clear();
    vi.resetModules();
    const { files } = await import('$lib/state/files.svelte');
    files.newFile();
    expect(files.isPristineDefault()).toBe(false);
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

describe('folders', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it('newFolder adds a folder and returns its id', async () => {
    const { files } = await import('$lib/state/files.svelte');
    const id = files.newFolder('Work');
    expect(files.folders.length).toBe(1);
    expect(files.folders[0]).toMatchObject({ id, name: 'Work' });
  });

  it('moveToFolder assigns a file to a folder', async () => {
    const { files } = await import('$lib/state/files.svelte');
    const id = files.newFolder('Work');
    const fileId = files.list[0].id;
    files.moveToFolder(fileId, id);
    expect(files.list[0].folderId).toBe(id);
    files.moveToFolder(fileId, null);
    expect(files.list[0].folderId).toBe(null);
  });

  it('renameFolder updates name and rejects empty', async () => {
    const { files } = await import('$lib/state/files.svelte');
    const id = files.newFolder('Work');
    files.renameFolder(id, 'Personal');
    expect(files.folders[0].name).toBe('Personal');
    files.renameFolder(id, '   ');
    expect(files.folders[0].name).toBe('Personal');
  });

  it('deleteFolder reparents children to null and leaves files intact', async () => {
    const { files } = await import('$lib/state/files.svelte');
    const id = files.newFolder('Work');
    const fileId = files.list[0].id;
    files.moveToFolder(fileId, id);
    const countBefore = files.list.length;
    files.deleteFolder(id);
    expect(files.folders.length).toBe(0);
    expect(files.list.length).toBe(countBefore);
    expect(files.list.find(f => f.id === fileId)?.folderId).toBe(null);
  });

  it('persists folders and folderId across reload', async () => {
    const mod1 = await import('$lib/state/files.svelte');
    await mod1.ready;
    const id = mod1.files.newFolder('Work');
    mod1.files.moveToFolder(mod1.files.list[0].id, id);
    await mod1.whenPersisted();

    vi.resetModules();
    const mod2 = await import('$lib/state/files.svelte');
    await mod2.ready;
    expect(mod2.files.folders.map(f => f.name)).toContain('Work');
    expect(mod2.files.list[0].folderId).toBe(mod2.files.folders[0].id);
  });

  it('replaceFromSync rebuilds folders from note folderName and assigns folderId', async () => {
    const { files } = await import('$lib/state/files.svelte');
    files.replaceFromSync([
      { name: 'a.md', content: 'a', updatedAt: 1, handle: null, dirty: false, folderName: 'Work' },
      { name: 'b.md', content: 'b', updatedAt: 1, handle: null, dirty: false, folderName: 'Work' },
      { name: 'c.md', content: 'c', updatedAt: 1, handle: null, dirty: false, folderName: null },
    ]);
    expect(files.folders.map(f => f.name)).toEqual(['Work']);
    const workId = files.folders[0].id;
    expect(files.list.filter(f => f.folderId === workId).map(f => f.name)).toEqual(['a.md', 'b.md']);
    expect(files.list.find(f => f.name === 'c.md')?.folderId).toBe(null);
  });

  it('replaceFromSync builds an empty folder from .gitkeep but hides the placeholder', async () => {
    const { files } = await import('$lib/state/files.svelte');
    files.replaceFromSync([
      { name: '.gitkeep', content: '', updatedAt: 1, handle: null, dirty: false, folderName: 'Empty' },
      { name: 'a.md', content: 'a', updatedAt: 1, handle: null, dirty: false, folderName: null },
    ]);
    expect(files.folders.map(f => f.name)).toContain('Empty');
    expect(files.list.map(f => f.name)).not.toContain('.gitkeep');
    expect(files.list.map(f => f.name)).toContain('a.md');
  });

  it('migrates legacy payload without folders/folderId', async () => {
    localStorage.setItem('nota-files', JSON.stringify({
      list: [{ id: 'a', name: 'old.md', content: '', dirty: false, updatedAt: 1 }],
      activeId: 'a',
    }));
    const mod = await import('$lib/state/files.svelte');
    await mod.ready;
    expect(mod.files.folders).toEqual([]);
    expect(mod.files.list[0].folderId).toBe(null);
  });
});

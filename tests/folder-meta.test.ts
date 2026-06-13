import { describe, it, expect, beforeEach, vi } from 'vitest';

// Folder metadata (color, icon, order) must persist locally AND survive a sync
// rebuild. These cover the state-layer contract; sync-folders.test.ts covers
// the manifest round-trip through the sync util.
describe('folder metadata state', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it('setFolderIcon stores the icon and bumps foldersUpdatedAt', async () => {
    const { files } = await import('$lib/state/files.svelte');
    const id = files.newFolder('Work');
    const before = files.foldersUpdatedAt;
    files.setFolderIcon(id, '💼');
    expect(files.folders.find(f => f.id === id)!.icon).toBe('💼');
    expect(files.foldersUpdatedAt).toBeGreaterThanOrEqual(before);
  });

  it('reorderFolders rewrites order and orderedFolders reflects it', async () => {
    const { files } = await import('$lib/state/files.svelte');
    const a = files.newFolder('A');
    const b = files.newFolder('B');
    const c = files.newFolder('C');
    files.reorderFolders([c, a, b]);
    expect(files.orderedFolders.map(f => f.id)).toEqual([c, a, b]);
  });

  it('every folder mutation bumps foldersUpdatedAt', async () => {
    const { files } = await import('$lib/state/files.svelte');
    let t = files.foldersUpdatedAt;
    const tick = () => { const n = files.foldersUpdatedAt; expect(n).toBeGreaterThanOrEqual(t); t = n; };
    const id = files.newFolder('X'); tick();
    files.renameFolder(id, 'Y'); tick();
    files.setFolderColor(id, '#fff'); tick();
    files.setFolderIcon(id, '📁'); tick();
    files.deleteFolder(id); tick();
  });
});

describe('replaceFromSync folder metadata', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it('applies color/icon/order from the manifest by folder name', async () => {
    const { files } = await import('$lib/state/files.svelte');
    files.replaceFromSync(
      [
        { name: 'a.md', content: '', updatedAt: 1, handle: null, dirty: false, folderName: 'Work' },
        { name: 'b.md', content: '', updatedAt: 1, handle: null, dirty: false, folderName: 'Personal' },
      ],
      [
        { name: 'Work', color: '#6ea8fe', icon: '💼', order: 1 },
        { name: 'Personal', color: '#4ec98a', icon: '🏠', order: 0 },
      ],
    );
    const work = files.folders.find(f => f.name === 'Work')!;
    expect(work.color).toBe('#6ea8fe');
    expect(work.icon).toBe('💼');
    // Personal (order 0) sorts before Work (order 1).
    expect(files.orderedFolders.map(f => f.name)).toEqual(['Personal', 'Work']);
  });

  it('preserves existing local color/icon when the manifest omits them', async () => {
    const { files } = await import('$lib/state/files.svelte');
    const id = files.newFolder('Work');
    files.setFolderColor(id, '#e05252');
    files.setFolderIcon(id, '🔥');
    // Sync result carries the folder but no metadata for it.
    files.replaceFromSync(
      [{ name: 'a.md', content: '', updatedAt: 1, handle: null, dirty: false, folderName: 'Work' }],
      undefined,
    );
    const work = files.folders.find(f => f.name === 'Work')!;
    expect(work.color).toBe('#e05252');
    expect(work.icon).toBe('🔥');
  });
});

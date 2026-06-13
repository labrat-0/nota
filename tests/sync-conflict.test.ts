import { describe, it, expect, beforeEach, vi } from 'vitest';

// Guards against silent data loss: syncAndReplace() snapshots local content,
// awaits the network round-trip, then calls replaceFromSync() with the merged
// result. Any edit the user makes *during* that await is unsaved (dirty) and
// must not be clobbered by the stale snapshot coming back from the server.
describe('replaceFromSync dirty-edit guard', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it('preserves a dirty local edit made while sync was in flight', async () => {
    const { files } = await import('$lib/state/files.svelte');

    // User typed after the sync snapshot was taken — file is dirty locally.
    files.updateContent('LOCAL EDIT IN FLIGHT');
    const name = files.activeFile!.name;
    expect(files.activeFile!.dirty).toBe(true);

    // Server echoes the older snapshot content for the same file.
    files.replaceFromSync([
      { name, content: 'STALE SNAPSHOT', updatedAt: 1, handle: null, dirty: false, folderName: null },
    ]);

    const after = files.list.find(f => f.name === name)!;
    expect(after.content).toBe('LOCAL EDIT IN FLIGHT');
    expect(after.dirty).toBe(true);
  });

  it('takes the remote content for a clean (non-dirty) file', async () => {
    const { files } = await import('$lib/state/files.svelte');
    const name = files.activeFile!.name;
    files.markClean(files.activeId);

    files.replaceFromSync([
      { name, content: 'REMOTE WINS', updatedAt: 999, handle: null, dirty: false, folderName: null },
    ]);

    const after = files.list.find(f => f.name === name)!;
    expect(after.content).toBe('REMOTE WINS');
    expect(after.dirty).toBe(false);
  });

  it('does not preserve when dirty content equals the incoming content', async () => {
    const { files } = await import('$lib/state/files.svelte');
    files.updateContent('SAME');
    const name = files.activeFile!.name;

    files.replaceFromSync([
      { name, content: 'SAME', updatedAt: 5, handle: null, dirty: false, folderName: null },
    ]);

    const after = files.list.find(f => f.name === name)!;
    expect(after.content).toBe('SAME');
    expect(after.dirty).toBe(false);
  });
});

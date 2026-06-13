import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockReplaceFromSync = vi.fn()
vi.mock('../src/lib/state/files.svelte', () => ({
  files: {
    get list() { return [] as { name: string; content: string; updatedAt: number; folderId: string | null; handle: null }[] },
    get folders() { return [{ id: 'f1', name: 'Work', color: '#6ea8fe', icon: '💼', order: 0 }] },
    get foldersUpdatedAt() { return 4242 },
    replaceFromSync: mockReplaceFromSync,
  },
}))

vi.mock('../src/lib/state/auth.svelte', () => ({
  auth: {
    getToken: () => 'test-token',
    apiBase: 'http://localhost:3000',
  },
}))

const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

const MANIFEST = { folder: '.nota', name: 'workspace.json' }

describe('syncAndReplace empty folders + manifest', () => {
  beforeEach(() => {
    vi.resetModules()
    mockFetch.mockReset()
    mockReplaceFromSync.mockReset()
  })

  it('sends a .gitkeep placeholder for a folder with no files', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [{ name: '.gitkeep', content: '', updatedAt: 1, folder: 'Work' }],
    })
    const { syncAndReplace } = await import('../src/lib/utils/sync')
    await syncAndReplace()

    const [, options] = mockFetch.mock.calls[0] as [string, RequestInit]
    const payload = JSON.parse(options.body as string)
    expect(payload).toContainEqual(
      expect.objectContaining({ name: '.gitkeep', folder: 'Work', content: '' })
    )
  })

  it('sends a folder-metadata manifest note carrying color/icon/order', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => [] })
    const { syncAndReplace } = await import('../src/lib/utils/sync')
    await syncAndReplace()

    const [, options] = mockFetch.mock.calls[0] as [string, RequestInit]
    const payload = JSON.parse(options.body as string)
    const manifestNote = payload.find(
      (n: { name: string; folder: string }) => n.folder === MANIFEST.folder && n.name === MANIFEST.name,
    )
    expect(manifestNote).toBeTruthy()
    expect(manifestNote.updatedAt).toBe(4242)
    const manifest = JSON.parse(manifestNote.content)
    expect(manifest.folders).toContainEqual(
      expect.objectContaining({ name: 'Work', color: '#6ea8fe', icon: '💼', order: 0 }),
    )
  })

  it('parses the manifest from the response and excludes it from visible notes', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [
        { name: 'a.md', content: '# A', updatedAt: 2, folder: 'Work' },
        {
          ...MANIFEST,
          updatedAt: 4242,
          content: JSON.stringify({ version: 1, folders: [{ name: 'Work', color: '#e05252', icon: '🔥', order: 1 }] }),
        },
      ],
    })
    const { syncAndReplace } = await import('../src/lib/utils/sync')
    await syncAndReplace()

    const [visible, folderMeta] = mockReplaceFromSync.mock.calls[0]
    // Manifest is not surfaced as a file.
    expect(visible).toEqual([
      expect.objectContaining({ name: 'a.md', folderName: 'Work', dirty: false }),
    ])
    expect(folderMeta).toEqual([
      expect.objectContaining({ name: 'Work', color: '#e05252', icon: '🔥', order: 1 }),
    ])
  })
})

describe('pullFromRemote', () => {
  beforeEach(() => {
    vi.resetModules()
    mockFetch.mockReset()
    mockReplaceFromSync.mockReset()
  })

  it('POSTs an empty payload and replaces local with the remote result', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [{ name: 'remote.md', content: '# R', updatedAt: 5, folder: 'Work' }],
    })
    const { pullFromRemote } = await import('../src/lib/utils/sync')
    await pullFromRemote()

    const [, options] = mockFetch.mock.calls[0] as [string, RequestInit]
    expect(JSON.parse(options.body as string)).toEqual([])
    const [visible] = mockReplaceFromSync.mock.calls[0]
    expect(visible).toEqual([
      expect.objectContaining({ name: 'remote.md', folderName: 'Work', dirty: false }),
    ])
  })

  it('is a no-op when the repo is empty', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => [] })
    const { pullFromRemote } = await import('../src/lib/utils/sync')
    await pullFromRemote()
    expect(mockReplaceFromSync).not.toHaveBeenCalled()
  })
})

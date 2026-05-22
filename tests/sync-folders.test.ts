import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockReplaceFromSync = vi.fn()
vi.mock('../src/lib/state/files.svelte', () => ({
  files: {
    get list() { return [] as { name: string; content: string; updatedAt: number; folderId: string | null; handle: null }[] },
    get folders() { return [{ id: 'f1', name: 'Work' }] },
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

describe('syncAndReplace empty folders', () => {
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
    expect(mockReplaceFromSync).toHaveBeenCalledWith([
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

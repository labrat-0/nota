import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockDeleteFile = vi.fn()
vi.mock('../src/lib/state/files.svelte', () => ({
  files: {
    get list() { return [{ id: '1', name: 'a.md', folderId: null }] },
    get folders() { return [] },
    deleteFile: mockDeleteFile,
  },
}))

vi.mock('../src/lib/state/auth.svelte', () => ({
  auth: {
    getToken: () => 'test-token',
    apiBase: 'http://localhost:3000',
    user: { has_repo_scope: true },
  },
}))

const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

describe('deleteNote', () => {
  beforeEach(() => {
    vi.resetModules()
    mockFetch.mockReset()
    mockDeleteFile.mockReset()
  })

  it('deletes locally and does not throw when remote reports not found', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 400,
      json: async () => ({ error: 'delete_failed', message: 'File not found on GitHub' }),
    })
    const { deleteNote } = await import('../src/lib/utils/delete')
    await expect(deleteNote('1', 'a.md')).resolves.toBeUndefined()
    expect(mockDeleteFile).toHaveBeenCalledWith('1')
  })

  it('deletes locally even when remote fails, then surfaces the error', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 502,
      json: async () => ({ error: 'github_error', message: 'GitHub delete failed: 500' }),
    })
    const { deleteNote, DeleteError } = await import('../src/lib/utils/delete')
    await expect(deleteNote('1', 'a.md')).rejects.toThrow(DeleteError)
    expect(mockDeleteFile).toHaveBeenCalledWith('1')
  })
})

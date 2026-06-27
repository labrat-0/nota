import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockDeleteFile = vi.fn()
vi.mock('../src/lib/state/files.svelte', () => ({
  files: {
    get list() { return [{ id: '1', name: 'a.md', folderId: null }] },
    get folders() { return [] },
    deleteFile: mockDeleteFile,
  },
}))

describe('deleteNote', () => {
  beforeEach(() => {
    vi.resetModules()
    mockDeleteFile.mockReset()
  })

  it('deletes the note from local storage', async () => {
    const { deleteNote } = await import('../src/lib/utils/delete')
    await expect(deleteNote('1', 'a.md')).resolves.toBeUndefined()
    expect(mockDeleteFile).toHaveBeenCalledWith('1')
  })
})

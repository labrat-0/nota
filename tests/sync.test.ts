import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockGetToken = vi.fn((): string | null => 'test-token')
const mockApiBase = 'http://localhost:3000'

vi.mock('../src/lib/state/auth.svelte', () => ({
  auth: {
    get getToken() { return mockGetToken },
    get apiBase() { return mockApiBase },
  },
}))

const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

describe('syncNotes', () => {
  beforeEach(() => {
    vi.resetModules()
    mockFetch.mockReset()
    mockGetToken.mockReturnValue('test-token')
  })

  it('POSTs notes to /sync and returns merged list', async () => {
    const remoteResult = [{ name: 'hello.md', content: '# Hello', updatedAt: 1000 }]
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => remoteResult,
    })

    const { syncNotes } = await import('../src/lib/utils/sync')
    const localNotes = [{ name: 'hello.md', content: '# Hello', updatedAt: 1000 }]
    const result = await syncNotes(localNotes)

    expect(mockFetch).toHaveBeenCalledOnce()
    const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/sync')
    expect(options.method).toBe('POST')
    const headers = options.headers as Record<string, string>
    expect(headers['Authorization']).toBe('Bearer test-token')
    expect(result).toEqual(remoteResult)
  })

  it('throws SyncError with status 403 when repo scope missing', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 403,
      json: async () => ({ error: 'repo_scope_required' }),
    })

    const { syncNotes, SyncError } = await import('../src/lib/utils/sync')
    await expect(syncNotes([])).rejects.toThrow(SyncError)
  })

  it('throws when no token available', async () => {
    mockGetToken.mockReturnValue(null)
    const { syncNotes } = await import('../src/lib/utils/sync')
    await expect(syncNotes([])).rejects.toThrow('Not authenticated')
  })
})

import { describe, it, expect, afterEach, mock } from 'bun:test'
import { dropboxList, dropboxUpload, dropboxDownload } from '../src/cloud/dropbox'
import { driveList } from '../src/cloud/gdrive'
import { onedriveList } from '../src/cloud/onedrive'
import { bitbucketListRepos } from '../src/cloud/bitbucket'

const realFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = realFetch
})

// Route mocked responses by URL substring.
function mockFetch(routes: Array<{ match: string; status?: number; json?: unknown; text?: string }>) {
  globalThis.fetch = mock(async (input: string | URL | Request) => {
    const url = typeof input === 'string' ? input : input.toString()
    const route = routes.find(r => url.includes(r.match))
    if (!route) return new Response('not mocked', { status: 404 })
    const status = route.status ?? 200
    if (route.text !== undefined) return new Response(route.text, { status })
    return new Response(JSON.stringify(route.json ?? {}), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  }) as typeof fetch
}

describe('dropbox provider', () => {
  it('list filters to markdown/text files and parses timestamps', async () => {
    mockFetch([{
      match: 'files/list_folder',
      json: {
        entries: [
          { '.tag': 'file', name: 'a.md', path_display: '/a.md', server_modified: '2024-01-01T00:00:00Z' },
          { '.tag': 'file', name: 'b.png', path_display: '/b.png' },
          { '.tag': 'folder', name: 'sub' },
          { '.tag': 'file', name: 'c.txt', path_display: '/c.txt' },
        ],
      },
    }])
    const files = await dropboxList('tok')
    expect(files.map(f => f.name).sort()).toEqual(['a.md', 'c.txt'])
    expect(files[0].modified).toBe(Date.parse('2024-01-01T00:00:00Z'))
  })

  it('upload throws on a non-ok response', async () => {
    mockFetch([{ match: 'files/upload', status: 400, text: 'bad' }])
    await expect(dropboxUpload('tok', 'x.md', 'hi')).rejects.toThrow(/Dropbox upload failed/)
  })

  it('download returns the body text', async () => {
    mockFetch([{ match: 'files/download', text: '# Hi' }])
    expect(await dropboxDownload('tok', '/x.md')).toBe('# Hi')
  })
})

describe('google drive provider', () => {
  it('list filters by extension', async () => {
    mockFetch([{
      match: 'drive/v3/files',
      json: { files: [
        { id: '1', name: 'doc.md', modifiedTime: '2024-02-02T00:00:00Z' },
        { id: '2', name: 'pic.jpg' },
      ] },
    }])
    const files = await driveList('tok')
    expect(files.map(f => f.name)).toEqual(['doc.md'])
    expect(files[0].path).toBe('1') // drive uses file id as path
  })
})

describe('onedrive provider', () => {
  it('list keeps only file items with markdown extensions', async () => {
    mockFetch([{
      match: 'approot/children',
      json: { value: [
        { id: 'a', name: 'note.md', file: {}, lastModifiedDateTime: '2024-03-03T00:00:00Z' },
        { id: 'b', name: 'folder', },
        { id: 'c', name: 'img.gif', file: {} },
      ] },
    }])
    const files = await onedriveList('tok')
    expect(files.map(f => f.name)).toEqual(['note.md'])
  })
})

describe('bitbucket provider', () => {
  it('lists repo full names', async () => {
    mockFetch([{
      match: '2.0/repositories',
      json: { values: [{ full_name: 'ws/repo1' }, { full_name: 'ws/repo2' }] },
    }])
    expect(await bitbucketListRepos('tok')).toEqual(['ws/repo1', 'ws/repo2'])
  })

  it('throws on a non-ok repos response', async () => {
    mockFetch([{ match: '2.0/repositories', status: 401 }])
    await expect(bitbucketListRepos('tok')).rejects.toThrow(/Bitbucket repos failed/)
  })
})

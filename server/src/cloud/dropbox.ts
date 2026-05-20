// Thin proxy for Dropbox file ops — list and save Markdown files inside the
// app folder (Apps/Nota when the app uses an app-folder scope; otherwise
// the user's root). Filename is treated as relative; we always prefix '/'.

export interface CloudFile {
  name: string
  path: string
  modified: number
}

interface DropboxListEntry {
  '.tag': 'file' | 'folder' | 'deleted'
  name: string
  path_display?: string
  client_modified?: string
  server_modified?: string
}

function normalisePath(name: string): string {
  const trimmed = name.replace(/^\/+/, '')
  return '/' + trimmed
}

export async function dropboxList(token: string): Promise<CloudFile[]> {
  const res = await fetch('https://api.dropboxapi.com/2/files/list_folder', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ path: '', recursive: true, limit: 200 }),
  })
  if (!res.ok) throw new Error(`Dropbox list failed: ${res.status}`)
  const body = await res.json() as { entries: DropboxListEntry[] }
  return body.entries
    .filter(e => e['.tag'] === 'file' && /\.(md|markdown|txt)$/i.test(e.name))
    .map(e => ({
      name: e.name,
      path: e.path_display ?? '/' + e.name,
      modified: e.server_modified ? Date.parse(e.server_modified) : Date.now(),
    }))
}

export async function dropboxDownload(token: string, path: string): Promise<string> {
  const res = await fetch('https://content.dropboxapi.com/2/files/download', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Dropbox-API-Arg': JSON.stringify({ path: normalisePath(path) }),
    },
  })
  if (!res.ok) throw new Error(`Dropbox download failed: ${res.status}`)
  return await res.text()
}

export async function dropboxUpload(token: string, filename: string, content: string): Promise<void> {
  const res = await fetch('https://content.dropboxapi.com/2/files/upload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/octet-stream',
      'Dropbox-API-Arg': JSON.stringify({
        path: normalisePath(filename),
        mode: 'overwrite',
        autorename: false,
        mute: true,
      }),
    },
    body: content,
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Dropbox upload failed: ${res.status} ${text}`)
  }
}

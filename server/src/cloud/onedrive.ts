// OneDrive proxy via Microsoft Graph. We use the "approot" special folder
// so Nota's files are isolated to a dedicated app folder.

import type { CloudFile } from './dropbox'

interface GraphDriveItem {
  id: string
  name: string
  file?: object
  lastModifiedDateTime?: string
  '@microsoft.graph.downloadUrl'?: string
}

export async function onedriveList(token: string): Promise<CloudFile[]> {
  const res = await fetch(
    'https://graph.microsoft.com/v1.0/me/drive/special/approot/children?$top=200',
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) throw new Error(`OneDrive list failed: ${res.status}`)
  const body = await res.json() as { value: GraphDriveItem[] }
  return body.value
    .filter(i => i.file && /\.(md|markdown|txt)$/i.test(i.name))
    .map(i => ({
      name: i.name,
      path: i.id,
      modified: i.lastModifiedDateTime ? Date.parse(i.lastModifiedDateTime) : Date.now(),
    }))
}

export async function onedriveDownload(token: string, fileId: string): Promise<string> {
  const res = await fetch(
    `https://graph.microsoft.com/v1.0/me/drive/items/${encodeURIComponent(fileId)}/content`,
    { headers: { Authorization: `Bearer ${token}` }, redirect: 'follow' },
  )
  if (!res.ok) throw new Error(`OneDrive download failed: ${res.status}`)
  return await res.text()
}

export async function onedriveUpload(token: string, filename: string, content: string): Promise<void> {
  const safe = encodeURIComponent(filename)
  const res = await fetch(
    `https://graph.microsoft.com/v1.0/me/drive/special/approot:/${safe}:/content`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'text/markdown',
      },
      body: content,
    },
  )
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`OneDrive upload failed: ${res.status} ${text}`)
  }
}

// Google Drive proxy — drive.file scope, so we only see files Nota itself
// created. List by name suffix; upsert by searching for an existing file
// with the same name.

import type { CloudFile } from './dropbox'

interface DriveFile {
  id: string
  name: string
  modifiedTime?: string
}

async function authHeaders(token: string): Promise<Record<string, string>> {
  return { Authorization: `Bearer ${token}` }
}

export async function driveList(token: string): Promise<CloudFile[]> {
  const q = encodeURIComponent("mimeType='text/markdown' or name contains '.md'")
  const fields = encodeURIComponent('files(id,name,modifiedTime)')
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=${fields}&pageSize=200`,
    { headers: await authHeaders(token) },
  )
  if (!res.ok) throw new Error(`Drive list failed: ${res.status}`)
  const body = await res.json() as { files: DriveFile[] }
  return body.files
    .filter(f => /\.(md|markdown|txt)$/i.test(f.name))
    .map(f => ({
      name: f.name,
      path: f.id,
      modified: f.modifiedTime ? Date.parse(f.modifiedTime) : Date.now(),
    }))
}

export async function driveDownload(token: string, fileId: string): Promise<string> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    { headers: await authHeaders(token) },
  )
  if (!res.ok) throw new Error(`Drive download failed: ${res.status}`)
  return await res.text()
}

async function findDriveFileIdByName(token: string, name: string): Promise<string | null> {
  const q = encodeURIComponent(`name='${name.replace(/'/g, "\\'")}' and trashed=false`)
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)`,
    { headers: await authHeaders(token) },
  )
  if (!res.ok) return null
  const body = await res.json() as { files: { id: string }[] }
  return body.files[0]?.id ?? null
}

export async function driveUpload(token: string, filename: string, content: string): Promise<void> {
  const existingId = await findDriveFileIdByName(token, filename)
  const boundary = '----nota-' + crypto.randomUUID()
  const metadata = JSON.stringify({ name: filename, mimeType: 'text/markdown' })
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${metadata}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: text/markdown\r\n\r\n` +
    `${content}\r\n` +
    `--${boundary}--`

  const url = existingId
    ? `https://www.googleapis.com/upload/drive/v3/files/${existingId}?uploadType=multipart`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart`
  const res = await fetch(url, {
    method: existingId ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Drive upload failed: ${res.status} ${text}`)
  }
}

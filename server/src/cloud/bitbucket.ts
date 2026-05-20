// Bitbucket proxy. Unlike the other providers Bitbucket files live in a
// repository + branch combo, so the path takes the form `workspace/repo/branch/file.md`.
// For Phase E we only ship OAuth + repo list; file list/save go through a
// user-supplied repo path passed by the client.

import type { CloudFile } from './dropbox'

interface BitbucketRepo {
  full_name: string
  mainbranch?: { name: string }
}

interface BitbucketFile {
  path: string
  type: string
  size?: number
  commit?: { date?: string }
}

export async function bitbucketListRepos(token: string): Promise<string[]> {
  const res = await fetch(
    'https://api.bitbucket.org/2.0/repositories?role=member&pagelen=100',
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) throw new Error(`Bitbucket repos failed: ${res.status}`)
  const body = await res.json() as { values: BitbucketRepo[] }
  return body.values.map(r => r.full_name)
}

export async function bitbucketList(
  token: string,
  repoFullName: string,
  branch: string,
): Promise<CloudFile[]> {
  const res = await fetch(
    `https://api.bitbucket.org/2.0/repositories/${repoFullName.split('/').map(encodeURIComponent).join('/')}/src/${branch}/?pagelen=100`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) throw new Error(`Bitbucket list failed: ${res.status}`)
  const body = await res.json() as { values: BitbucketFile[] }
  return body.values
    .filter(f => f.type === 'commit_file' && /\.(md|markdown|txt)$/i.test(f.path))
    .map(f => ({
      name: f.path.split('/').pop() || f.path,
      path: f.path,
      modified: f.commit?.date ? Date.parse(f.commit.date) : Date.now(),
    }))
}

export async function bitbucketDownload(
  token: string,
  repoFullName: string,
  branch: string,
  path: string,
): Promise<string> {
  const res = await fetch(
    `https://api.bitbucket.org/2.0/repositories/${repoFullName.split('/').map(encodeURIComponent).join('/')}/src/${branch}/${path}`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) throw new Error(`Bitbucket download failed: ${res.status}`)
  return await res.text()
}

export async function bitbucketUpload(
  token: string,
  repoFullName: string,
  branch: string,
  path: string,
  content: string,
  message: string,
): Promise<void> {
  // Bitbucket's commit endpoint takes multipart form-data; each field name
  // is the destination path, value is the file content.
  const form = new FormData()
  form.append(path, new Blob([content], { type: 'text/markdown' }), path)
  form.append('branch', branch)
  form.append('message', message)
  const res = await fetch(
    `https://api.bitbucket.org/2.0/repositories/${repoFullName.split('/').map(encodeURIComponent).join('/')}/src`,
    { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form },
  )
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Bitbucket upload failed: ${res.status} ${text}`)
  }
}

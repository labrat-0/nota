const GH_API = 'https://api.github.com'

function ghHeaders(token: string) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  }
}

export interface GhFile {
  name: string
  content: string  // decoded (not base64)
  sha: string
  remoteCommitTime: number  // ms timestamp
}

export async function ensureRepo(token: string, login: string): Promise<void> {
  const checkRes = await fetch(`${GH_API}/repos/${login}/nota-notes`, {
    headers: ghHeaders(token),
  })
  if (checkRes.status === 404) {
    const createRes = await fetch(`${GH_API}/user/repos`, {
      method: 'POST',
      headers: { ...ghHeaders(token), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'nota-notes',
        description: 'Notes synced from Nota',
        private: true,
        auto_init: true,
      }),
    })
    if (!createRes.ok) {
      const err = await createRes.json() as { message?: string }
      throw new Error(`Failed to create nota-notes repo: ${err.message ?? createRes.status}`)
    }
  } else if (!checkRes.ok) {
    throw new Error(`Failed to check repo: ${checkRes.status}`)
  }
}

export async function listRepoFiles(token: string, login: string): Promise<Array<{ name: string; sha: string }>> {
  const res = await fetch(`${GH_API}/repos/${login}/nota-notes/contents/`, {
    headers: ghHeaders(token),
  })
  if (res.status === 404) return []  // empty repo
  if (!res.ok) throw new Error(`Failed to list repo contents: ${res.status}`)
  const items = await res.json() as Array<{ name: string; sha: string; type: string }>
  return items.filter(f => f.type === 'file' && f.name.endsWith('.md'))
}

export async function getFileWithCommitTime(
  token: string,
  login: string,
  filename: string,
  sha: string
): Promise<GhFile> {
  // Get content
  const contentRes = await fetch(`${GH_API}/repos/${login}/nota-notes/contents/${filename}`, {
    headers: ghHeaders(token),
  })
  if (!contentRes.ok) throw new Error(`Failed to get file ${filename}: ${contentRes.status}`)
  const contentData = await contentRes.json() as { content: string; sha: string }
  const content = atob(contentData.content.replace(/\n/g, ''))

  // Get last commit time for this file
  const commitRes = await fetch(
    `${GH_API}/repos/${login}/nota-notes/commits?path=${filename}&per_page=1`,
    { headers: ghHeaders(token) }
  )
  if (!commitRes.ok) throw new Error(`Failed to get commit time for ${filename}: ${commitRes.status}`)
  const commits = await commitRes.json() as Array<{ commit: { committer: { date: string } } }>
  const remoteCommitTime = commits[0]
    ? new Date(commits[0].commit.committer.date).getTime()
    : 0

  return { name: filename, content, sha, remoteCommitTime }
}

export async function putFile(
  token: string,
  login: string,
  filename: string,
  content: string,
  sha: string | null  // null for new files
): Promise<void> {
  const body: Record<string, unknown> = {
    message: `sync: update ${filename}`,
    content: btoa(unescape(encodeURIComponent(content))),
  }
  if (sha) body.sha = sha
  const res = await fetch(`${GH_API}/repos/${login}/nota-notes/contents/${filename}`, {
    method: 'PUT',
    headers: { ...ghHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const err = await res.json() as { message?: string }
    throw new Error(`Failed to put ${filename}: ${err.message ?? res.status}`)
  }
}

export async function deleteFile(token: string, login: string, filename: string): Promise<void> {
  const url = `${GH_API}/repos/${login}/nota-notes/contents/${filename}`

  // First, get the current file to get its SHA
  const getRes = await fetch(url, {
    headers: ghHeaders(token),
  })

  if (!getRes.ok) {
    if (getRes.status === 404) throw new Error('File not found on GitHub')
    throw new Error(`GitHub API error: ${getRes.status}`)
  }

  const { sha } = await getRes.json() as { sha: string }

  // Now delete it
  const deleteRes = await fetch(url, {
    method: 'DELETE',
    headers: { ...ghHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: `Delete ${filename}`, sha }),
  })

  if (!deleteRes.ok) {
    throw new Error(`GitHub delete failed: ${deleteRes.status}`)
  }
}

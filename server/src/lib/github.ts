const GH_API = 'https://api.github.com'

function ghHeaders(token: string) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  }
}

export interface GhFile {
  name: string  // repo-relative path, e.g. "Work/note.md" or "note.md"
  content: string  // decoded (not base64)
  sha: string
  remoteCommitTime: number  // ms timestamp
}

// Encode a repo-relative path for use in a GitHub contents URL: each segment is
// percent-encoded but the slash separators are preserved.
function encodePath(path: string): string {
  return path.split('/').map(encodeURIComponent).join('/')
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

// List every .md file in the repo, recursively, returning repo-relative paths
// (e.g. "Work/note.md") so single-level folders round-trip as subdirectories.
// Returns every file (not just .md): Nota lets a note be named anything and
// pushes it as-is, so pull must be symmetric or those files (and any folder
// without a .md, e.g. one holding only a .gitkeep) silently disappear on sync.
export async function listRepoFiles(token: string, login: string): Promise<Array<{ name: string; sha: string }>> {
  const res = await fetch(`${GH_API}/repos/${login}/nota-notes/git/trees/HEAD?recursive=1`, {
    headers: ghHeaders(token),
  })
  if (res.status === 404 || res.status === 409) return []  // empty / uninitialized repo
  if (!res.ok) throw new Error(`Failed to list repo contents: ${res.status}`)
  const data = await res.json() as { tree: Array<{ path: string; sha: string; type: string }> }
  return data.tree
    .filter(t => t.type === 'blob')
    .map(t => ({ name: t.path, sha: t.sha }))
}

export async function getFileWithCommitTime(
  token: string,
  login: string,
  filename: string,
  sha: string
): Promise<GhFile> {
  const encoded = encodePath(filename)

  // Get content
  const contentRes = await fetch(`${GH_API}/repos/${login}/nota-notes/contents/${encoded}`, {
    headers: ghHeaders(token),
  })
  if (!contentRes.ok) throw new Error(`Failed to get file ${filename}: ${contentRes.status}`)
  const contentData = await contentRes.json() as { content: string; sha: string }
  // Reverse putFile's btoa(unescape(encodeURIComponent(...))) so multibyte
  // UTF-8 (e.g. emoji) round-trips intact instead of decoding as Latin-1. Fall
  // back to the raw bytes if the content isn't valid UTF-8 (don't throw — a
  // single bad file must not break the whole sync).
  const raw = atob(contentData.content.replace(/\n/g, ''))
  let content: string
  try {
    content = decodeURIComponent(escape(raw))
  } catch {
    content = raw
  }

  // Get last commit time for this file
  const commitRes = await fetch(
    `${GH_API}/repos/${login}/nota-notes/commits?path=${encodeURIComponent(filename)}&per_page=1`,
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
  const res = await fetch(`${GH_API}/repos/${login}/nota-notes/contents/${encodePath(filename)}`, {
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
  const url = `${GH_API}/repos/${login}/nota-notes/contents/${encodePath(filename)}`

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

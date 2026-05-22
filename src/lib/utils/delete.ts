import { files } from '$lib/state/files.svelte';
import { auth } from '$lib/state/auth.svelte';

export class DeleteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DeleteError';
  }
}

export async function deleteNote(id: string, filename: string): Promise<void> {
  const token = auth.getToken();
  const hasRepoScope = auth.user?.has_repo_scope ?? false;

  // Build the repo path so a foldered note is removed from its subdirectory,
  // matching how sync stores it ("<folder>/<name>").
  const file = files.list.find(f => f.id === id);
  const folderName = file?.folderId
    ? files.folders.find(fo => fo.id === file.folderId)?.name
    : null;
  const repoPath = folderName ? `${folderName}/${filename}` : filename;

  // Remote delete if signed in with repo scope. A note that was never synced
  // isn't on GitHub, so a "not found" response is expected and treated as
  // success. Any other remote failure is remembered but must not block the
  // local delete — surface it only after the local copy is gone.
  let remoteError: DeleteError | null = null;
  if (token && hasRepoScope) {
    const res = await fetch(`${auth.apiBase}/sync/${encodeURIComponent(repoPath)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({})) as { error?: string; message?: string };
      const notFound = /not found/i.test(body.message ?? '');
      if (!notFound) {
        remoteError = new DeleteError(body.error ?? `Delete failed: ${res.status}`);
      }
    }
  }

  // Always delete locally — a flaky or not-found remote never strands the file.
  files.deleteFile(id);

  if (remoteError) throw remoteError;
}

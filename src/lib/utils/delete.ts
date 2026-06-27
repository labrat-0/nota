import { files } from '$lib/state/files.svelte';

export class DeleteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DeleteError';
  }
}

export async function deleteNote(id: string, _filename: string): Promise<void> {
  // Notes live entirely in local storage, so deletion is a local operation.
  files.deleteFile(id);
}

export function isFsaSupported(): boolean {
  return typeof window !== 'undefined' && 'showOpenFilePicker' in window;
}

export async function openFile(): Promise<{ name: string; content: string; handle: FileSystemFileHandle | null } | null> {
  if (isFsaSupported()) {
    try {
      const [handle] = await (window as any).showOpenFilePicker({
        types: [{ description: 'Markdown', accept: { 'text/markdown': ['.md', '.markdown'] } }],
      });
      const content = await readFile(handle);
      return { name: handle.name, content, handle };
    } catch (e: any) {
      if (e?.name === 'AbortError') return null;
      throw e;
    }
  }
  // Fallback for browsers without File System Access API (Firefox, Safari)
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.md,.markdown,text/markdown';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      resolve({ name: file.name, content: await file.text(), handle: null });
    };
    input.click();
  });
}

export async function readFile(handle: FileSystemFileHandle): Promise<string> {
  const file = await handle.getFile();
  return file.text();
}

export async function saveFile(handle: FileSystemFileHandle, content: string): Promise<void> {
  const writable = await (handle as any).createWritable();
  await writable.write(content);
  await writable.close();
}

export async function saveFileAs(
  content: string,
  suggestedName = 'untitled.md',
): Promise<FileSystemFileHandle | null> {
  if (!isFsaSupported()) {
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = suggestedName;
    a.click();
    URL.revokeObjectURL(url);
    return null;
  }
  try {
    const handle = await (window as any).showSaveFilePicker({
      suggestedName,
      types: [{ description: 'Markdown', accept: { 'text/markdown': ['.md'] } }],
    });
    await saveFile(handle, content);
    return handle;
  } catch (e: any) {
    if (e?.name === 'AbortError') return null;
    throw e;
  }
}

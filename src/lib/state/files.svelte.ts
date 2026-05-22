import { nanoid } from '$lib/utils/nanoid';
import { loadJSON, saveJSON } from '$lib/utils/storage';

export interface FileEntry {
  id: string;
  name: string;
  content: string;
  handle: FileSystemFileHandle | null;
  dirty: boolean;
  updatedAt: number;
  folderId: string | null;
}

export interface Folder {
  id: string;
  name: string;
  color?: string | null;
}

const STORAGE_KEY = 'nota-files'

const WELCOME_CONTENT = `# Welcome to Nota 👋

A fast, local-first markdown editor. Everything you write is saved in your
browser automatically — no account needed to start.

## Get started
- Type here. The **live preview** updates as you write.
- Press the toolbar buttons to toggle the sidebar and preview.

## Organize with folders
- Click **📁 New Folder** at the bottom of the sidebar.
- **Drag** any document onto a folder to file it — drag back to **Unfiled** to remove.
- Deleting a folder keeps its files (they move to Unfiled).

## More features
- **Templates** — 40+ starting points (blog, spec, README, and more).
- **Focus mode** — distraction-free writing with a word goal.
- **Visual table editor** — build GFM tables without the syntax.
- **Import** — drop in a \`.docx\` and Nota converts it to markdown.
- **Export** — Markdown, plus PDF / HTML / DOCX / EPUB / RST.
- **Sync** — push notes to GitHub, or link Drive / OneDrive / Dropbox.
- **AI template-fill** — bring your own API key (stored in your browser).

## On mobile / as an app
- **Install it**: use your browser's *Install app* / *Add to Home Screen* —
  Nota runs offline as a PWA.
- On phones, switch between **Files · Edit · Preview** with the bottom tab bar.

---

*This welcome note is yours — edit or delete it freely.*
`;

const initialFile: FileEntry = {
  id: nanoid(),
  name: 'welcome.md',
  content: WELCOME_CONTENT,
  handle: null,
  dirty: false,
  updatedAt: Date.now(),
  folderId: null,
};

function loadFromStorage(): { list: FileEntry[]; activeId: string; folders: Folder[] } {
  const parsed = loadJSON<{ list: Omit<FileEntry, 'handle'>[]; activeId: string; folders?: Folder[] } | null>(STORAGE_KEY, null)
  if (!parsed || !Array.isArray(parsed.list)) {
    return { list: [initialFile], activeId: initialFile.id, folders: [] }
  }
  const list = parsed.list.map(f => ({ ...f, handle: null, updatedAt: f.updatedAt ?? Date.now(), folderId: f.folderId ?? null }))
  return { list, activeId: parsed.activeId, folders: Array.isArray(parsed.folders) ? parsed.folders : [] }
}

const _files = $state<{ list: FileEntry[]; activeId: string; folders: Folder[] }>(loadFromStorage());

function persist() {
  saveJSON(STORAGE_KEY, {
    list: _files.list.map(({ handle: _h, ...rest }) => rest),
    activeId: _files.activeId,
    folders: _files.folders,
  })
}

export const files = {
  get list() { return _files.list; },
  get activeId() { return _files.activeId; },
  get activeFile(): FileEntry | undefined {
    return _files.list.find(f => f.id === _files.activeId);
  },
  get folders() { return _files.folders; },

  newFolder(name = 'New Folder') {
    const folder: Folder = { id: nanoid(), name };
    _files.folders.push(folder);
    persist();
    return folder.id;
  },

  renameFolder(id: string, name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    const folder = _files.folders.find(f => f.id === id);
    if (folder) { folder.name = trimmed; persist(); }
  },

  setFolderColor(id: string, color: string | null) {
    const folder = _files.folders.find(f => f.id === id);
    if (folder) { folder.color = color; persist(); }
  },

  deleteFolder(id: string) {
    const index = _files.folders.findIndex(f => f.id === id);
    if (index === -1) return;
    for (const f of _files.list) {
      if (f.folderId === id) f.folderId = null;
    }
    _files.folders.splice(index, 1);
    persist();
  },

  moveToFolder(fileId: string, folderId: string | null) {
    const f = _files.list.find(f => f.id === fileId);
    if (f) { f.folderId = folderId; persist(); }
  },

  newFile() {
    const f: FileEntry = { id: nanoid(), name: 'untitled.md', content: '', handle: null, dirty: false, updatedAt: Date.now(), folderId: null };
    _files.list.push(f);
    _files.activeId = f.id;
    persist();
  },

  setActive(id: string) {
    if (_files.list.some(f => f.id === id)) { _files.activeId = id; persist(); }
  },

  updateContent(content: string) {
    const f = _files.list.find(f => f.id === _files.activeId);
    if (f) { f.content = content; f.dirty = true; f.updatedAt = Date.now(); persist(); }
  },

  addFile(entry: Omit<FileEntry, 'id' | 'folderId' | 'updatedAt'> & { folderId?: string | null; updatedAt?: number }) {
    const f = { ...entry, id: nanoid(), updatedAt: entry.updatedAt ?? Date.now(), folderId: entry.folderId ?? null };
    _files.list.push(f);
    _files.activeId = f.id;
    persist();
    return f.id;
  },

  setHandle(id: string, handle: FileSystemFileHandle) {
    const f = _files.list.find(f => f.id === id);
    if (f) { f.handle = handle; f.dirty = false; persist(); }
  },

  markClean(id: string) {
    const f = _files.list.find(f => f.id === id);
    if (f) { f.dirty = false; persist(); }
  },

  renameFile(id: string, name: string) {
    const f = _files.list.find(f => f.id === id);
    if (f) { f.name = name; persist(); }
  },

  deleteFile(id: string) {
    const index = _files.list.findIndex(f => f.id === id);
    if (index === -1) return;

    const wasActive = _files.activeId === id;
    _files.list.splice(index, 1);

    // If no files left, create new untitled
    if (_files.list.length === 0) {
      const newFile: FileEntry = {
        id: nanoid(),
        name: 'untitled.md',
        content: '',
        handle: null,
        dirty: false,
        updatedAt: Date.now(),
        folderId: null
      };
      _files.list.push(newFile);
      _files.activeId = newFile.id;
    } else if (wasActive) {
      // Only switch active file if we still have files
      const nextIndex = Math.min(index, _files.list.length - 1);
      _files.activeId = _files.list[nextIndex]?.id ?? '';
    }

    persist();
  },

  replaceAll(entries: (Omit<FileEntry, 'id' | 'folderId'> & { folderId?: string | null })[]) {
    const newList = entries.map(e => ({ ...e, id: nanoid(), folderId: e.folderId ?? null }))
    _files.list.length = 0
    _files.list.push(...newList)
    _files.activeId = newList[0]?.id ?? ''
    persist()
  },

  // Replace the whole workspace from a sync result. Each note carries a
  // folderName (or null); folders are rebuilt from the distinct names, reusing
  // an existing folder's id when the name matches so collapse state survives.
  replaceFromSync(notes: (Omit<FileEntry, 'id' | 'folderId'> & { folderName: string | null })[]) {
    const existingByName = new Map(_files.folders.map(f => [f.name, f]))
    const idByName = new Map<string, string>()
    const newFolders: Folder[] = []
    for (const n of notes) {
      if (n.folderName && !idByName.has(n.folderName)) {
        const folder = existingByName.get(n.folderName) ?? { id: nanoid(), name: n.folderName }
        idByName.set(n.folderName, folder.id)
        newFolders.push(folder)
      }
    }
    const newList: FileEntry[] = notes.map(({ folderName, ...rest }) => ({
      ...rest,
      id: nanoid(),
      folderId: folderName ? idByName.get(folderName)! : null,
    }))
    _files.folders = newFolders
    _files.list.length = 0
    _files.list.push(...newList)
    _files.activeId = newList[0]?.id ?? ''
    persist()
  },

  // Explicit "Save Session" affordance — mutations already persist on every
  // change, so this is a no-op re-write that exists to back up the UI button
  // with a visible Save action and a "Saved ✓" toast.
  saveSession() {
    persist();
  },

  deleteActive() {
    const id = _files.activeId;
    if (id) this.deleteFile(id);
  },
};

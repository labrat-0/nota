import { nanoid } from '$lib/utils/nanoid';

export interface FileEntry {
  id: string;
  name: string;
  content: string;
  handle: FileSystemFileHandle | null;
  dirty: boolean;
  updatedAt: number;
}

const STORAGE_KEY = 'nota-files'

const initialFile: FileEntry = {
  id: nanoid(),
  name: 'untitled.md',
  content: '',
  handle: null,
  dirty: false,
  updatedAt: Date.now(),
};

function loadFromStorage(): { list: FileEntry[]; activeId: string } {
  if (typeof localStorage === 'undefined') return { list: [initialFile], activeId: initialFile.id }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { list: [initialFile], activeId: initialFile.id }
    const parsed = JSON.parse(raw) as { list: Omit<FileEntry, 'handle'>[]; activeId: string }
    const list = parsed.list.map(f => ({ ...f, handle: null, updatedAt: f.updatedAt ?? Date.now() }))
    return { list, activeId: parsed.activeId }
  } catch {
    return { list: [initialFile], activeId: initialFile.id }
  }
}

const _files = $state<{ list: FileEntry[]; activeId: string }>(loadFromStorage());

function persist() {
  if (typeof localStorage === 'undefined') return
  const serializable = {
    list: _files.list.map(({ handle: _h, ...rest }) => rest),
    activeId: _files.activeId,
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable))
}

export const files = {
  get list() { return _files.list; },
  get activeId() { return _files.activeId; },
  get activeFile(): FileEntry | undefined {
    return _files.list.find(f => f.id === _files.activeId);
  },

  newFile() {
    const f: FileEntry = { id: nanoid(), name: 'untitled.md', content: '', handle: null, dirty: false, updatedAt: Date.now() };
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

  addFile(entry: Omit<FileEntry, 'id'>) {
    const f = { ...entry, id: nanoid(), updatedAt: entry.updatedAt ?? Date.now() };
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
        updatedAt: Date.now()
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

  replaceAll(entries: Omit<FileEntry, 'id'>[]) {
    const newList = entries.map(e => ({ ...e, id: nanoid() }))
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

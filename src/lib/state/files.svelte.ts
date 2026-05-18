import { nanoid } from '$lib/utils/nanoid';

export interface FileEntry {
  id: string;
  name: string;
  content: string;
  handle: FileSystemFileHandle | null;
  dirty: boolean;
}

const initialFile: FileEntry = {
  id: nanoid(),
  name: 'untitled.md',
  content: '',
  handle: null,
  dirty: false,
};

const _files = $state<{ list: FileEntry[]; activeId: string }>({
  list: [initialFile],
  activeId: initialFile.id,
});

export const files = {
  get list() { return _files.list; },
  get activeId() { return _files.activeId; },
  get activeFile(): FileEntry | undefined {
    return _files.list.find(f => f.id === _files.activeId);
  },

  newFile() {
    const f: FileEntry = { id: nanoid(), name: 'untitled.md', content: '', handle: null, dirty: false };
    _files.list.push(f);
    _files.activeId = f.id;
  },

  setActive(id: string) {
    if (_files.list.some(f => f.id === id)) _files.activeId = id;
  },

  updateContent(content: string) {
    const f = _files.list.find(f => f.id === _files.activeId);
    if (f) { f.content = content; f.dirty = true; }
  },

  addFile(entry: Omit<FileEntry, 'id'>) {
    const f = { ...entry, id: nanoid() };
    _files.list.push(f);
    _files.activeId = f.id;
    return f.id;
  },

  setHandle(id: string, handle: FileSystemFileHandle) {
    const f = _files.list.find(f => f.id === id);
    if (f) { f.handle = handle; f.dirty = false; }
  },

  markClean(id: string) {
    const f = _files.list.find(f => f.id === id);
    if (f) f.dirty = false;
  },

  renameFile(id: string, name: string) {
    const f = _files.list.find(f => f.id === id);
    if (f) f.name = name;
  },
};

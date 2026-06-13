import { nanoid } from '$lib/utils/nanoid';
import { loadString, removeKey } from '$lib/utils/storage';
import { idbGet, idbSet } from '$lib/utils/idb';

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
  icon?: string | null;
  order?: number;
}

// Folder metadata as carried in the synced workspace manifest. Keyed by folder
// name (the unit of folder identity in sync, matching repo directories).
export interface FolderMeta {
  name: string;
  color?: string | null;
  icon?: string | null;
  order?: number;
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
- **Sync** — push notes to GitHub.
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

type Persisted = { list: Omit<FileEntry, 'handle'>[]; activeId: string; folders?: Folder[]; foldersUpdatedAt?: number }

function normalize(parsed: Persisted | null | undefined): { list: FileEntry[]; activeId: string; folders: Folder[]; foldersUpdatedAt: number } {
  if (!parsed || !Array.isArray(parsed.list) || parsed.list.length === 0) {
    return { list: [initialFile], activeId: initialFile.id, folders: [], foldersUpdatedAt: 0 }
  }
  const list = parsed.list.map(f => ({ ...f, handle: null, updatedAt: f.updatedAt ?? Date.now(), folderId: f.folderId ?? null }))
  return {
    list,
    activeId: parsed.activeId,
    folders: Array.isArray(parsed.folders) ? parsed.folders : [],
    foldersUpdatedAt: parsed.foldersUpdatedAt ?? 0,
  }
}

// Start from the synchronous default so SSR/first paint and the sync consumer
// API are unaffected; the real workspace is loaded asynchronously by hydrate().
const _files = $state<{ list: FileEntry[]; activeId: string; folders: Folder[]; foldersUpdatedAt: number }>(normalize(null));

// Bump the folder-metadata clock whenever any folder field changes. The manifest
// sync uses this as a last-write-wins timestamp across devices.
function touchFolders() {
  _files.foldersUpdatedAt = Math.max(Date.now(), _files.foldersUpdatedAt + 1);
}

// Guard so an early persist() (default state) can't clobber real IndexedDB data
// before hydrate() has loaded it.
let hydrated = false;

// Resolves once the most recent persist() has been written. Exposed for tests
// that reload the module and need the previous write to have committed.
let lastWrite: Promise<void> = Promise.resolve();

function persist() {
  if (!hydrated) return;
  // $state.snapshot strips the reactive proxies; IndexedDB's structured clone
  // cannot serialise Svelte proxy objects.
  lastWrite = idbSet(STORAGE_KEY, $state.snapshot({
    list: _files.list.map(({ handle: _h, ...rest }) => rest),
    activeId: _files.activeId,
    folders: _files.folders,
    foldersUpdatedAt: _files.foldersUpdatedAt,
  })).catch(() => { /* non-fatal */ })
}

export const whenPersisted = () => lastWrite;

// Load the workspace from IndexedDB on the client. Migrates a pre-existing
// localStorage copy (older versions) into IndexedDB once, then removes it.
async function hydrate() {
  let data = await idbGet<Persisted>(STORAGE_KEY)
  if (!data) {
    const raw = loadString(STORAGE_KEY)
    if (raw) {
      try { data = JSON.parse(raw) as Persisted } catch { data = undefined }
      if (data) { await idbSet(STORAGE_KEY, data); removeKey(STORAGE_KEY) }
    }
  }
  if (data && Array.isArray(data.list) && data.list.length > 0) {
    const n = normalize(data)
    _files.list.length = 0
    _files.list.push(...n.list)
    _files.activeId = n.activeId
    _files.folders = n.folders
    _files.foldersUpdatedAt = n.foldersUpdatedAt
  }
  hydrated = true
  persist()  // seed IndexedDB when starting from the default workspace
}

// Resolves when the client workspace has loaded; app boot and tests can await
// it. Resolves immediately where IndexedDB is unavailable (SSR).
export const ready: Promise<void> =
  typeof indexedDB !== 'undefined' ? hydrate() : ((hydrated = true), Promise.resolve());

export const files = {
  get list() { return _files.list; },
  get activeId() { return _files.activeId; },
  get activeFile(): FileEntry | undefined {
    return _files.list.find(f => f.id === _files.activeId);
  },
  get folders() { return _files.folders; },
  get foldersUpdatedAt() { return _files.foldersUpdatedAt; },

  // Folders in display order: explicit `order` first, ties broken by insertion
  // index so folders without an order keep a stable position.
  get orderedFolders(): Folder[] {
    return _files.folders
      .map((f, i) => ({ f, i }))
      .sort((a, b) => (a.f.order ?? a.i) - (b.f.order ?? b.i) || a.i - b.i)
      .map(({ f }) => f);
  },

  // True when the workspace is the untouched default welcome doc — used to
  // decide whether a fresh device should pull remote content rather than push
  // its placeholder welcome file.
  isPristineDefault(): boolean {
    return _files.list.length === 1
      && !_files.list[0].dirty
      && _files.list[0].name === 'welcome.md'
      && _files.list[0].content === WELCOME_CONTENT;
  },

  newFolder(name = 'New Folder') {
    // New folders land at the end of the current display order.
    const order = _files.folders.length;
    const folder: Folder = { id: nanoid(), name, order };
    _files.folders.push(folder);
    touchFolders();
    persist();
    return folder.id;
  },

  renameFolder(id: string, name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    const folder = _files.folders.find(f => f.id === id);
    if (folder) { folder.name = trimmed; touchFolders(); persist(); }
  },

  setFolderColor(id: string, color: string | null) {
    const folder = _files.folders.find(f => f.id === id);
    if (folder) { folder.color = color; touchFolders(); persist(); }
  },

  setFolderIcon(id: string, icon: string | null) {
    const folder = _files.folders.find(f => f.id === id);
    if (folder) { folder.icon = icon; touchFolders(); persist(); }
  },

  // Rewrite folder display order from an ordered list of ids. Ids not present
  // are appended after, keeping their relative order.
  reorderFolders(orderedIds: string[]) {
    const rank = new Map(orderedIds.map((id, i) => [id, i]));
    for (const f of _files.folders) {
      f.order = rank.has(f.id) ? rank.get(f.id)! : rank.size + (f.order ?? 0);
    }
    touchFolders();
    persist();
  },

  deleteFolder(id: string) {
    const index = _files.folders.findIndex(f => f.id === id);
    if (index === -1) return;
    for (const f of _files.list) {
      if (f.folderId === id) f.folderId = null;
    }
    _files.folders.splice(index, 1);
    touchFolders();
    persist();
  },

  moveToFolder(fileId: string, folderId: string | null) {
    const f = _files.list.find(f => f.id === fileId);
    if (f) { f.folderId = folderId; touchFolders(); persist(); }
  },

  newFile(folderId: string | null = null) {
    const f: FileEntry = { id: nanoid(), name: 'untitled.md', content: '', handle: null, dirty: false, updatedAt: Date.now(), folderId };
    _files.list.push(f);
    _files.activeId = f.id;
    persist();
    return f.id;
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
  // `folderMeta` (from the synced workspace manifest) supplies color/icon/order
  // by folder name; omitted fields fall back to the existing local value.
  replaceFromSync(
    notes: (Omit<FileEntry, 'id' | 'folderId'> & { folderName: string | null })[],
    folderMeta?: FolderMeta[],
  ) {
    // Guard against losing in-flight edits: a sync snapshots local content, then
    // awaits the network round-trip. Edits made during that window are still
    // dirty and would be silently overwritten by the stale snapshot coming back.
    // Key currently-dirty files by folder+name so we can keep the local copy
    // when the incoming content differs (a real unsaved divergence).
    const folderNameById = new Map(_files.folders.map(f => [f.id, f.name]))
    const dirtyByKey = new Map<string, { content: string; updatedAt: number }>()
    for (const f of _files.list) {
      if (!f.dirty) continue
      const fname = f.folderId ? (folderNameById.get(f.folderId) ?? null) : null
      dirtyByKey.set(`${fname ?? ''} ${f.name}`, { content: f.content, updatedAt: f.updatedAt })
    }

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
    // A manifest may list a folder that has no notes (and whose .gitkeep didn't
    // round-trip yet) — make sure it still appears.
    for (const m of folderMeta ?? []) {
      if (!idByName.has(m.name)) {
        const folder = existingByName.get(m.name) ?? { id: nanoid(), name: m.name }
        idByName.set(m.name, folder.id)
        newFolders.push(folder)
      }
    }
    // Apply manifest metadata by name. Omitted fields keep the existing local
    // value so a partial/old manifest never wipes a setting.
    const metaByName = new Map((folderMeta ?? []).map(m => [m.name, m]))
    for (const folder of newFolders) {
      const m = metaByName.get(folder.name)
      if (!m) continue
      if (m.color !== undefined) folder.color = m.color
      if (m.icon !== undefined) folder.icon = m.icon
      if (m.order !== undefined) folder.order = m.order
    }
    newFolders.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    // `.gitkeep` entries exist only to materialise an empty folder on GitHub
    // (the folder is rebuilt from its name in the loop above) — keep them out
    // of the visible file list.
    const newList: FileEntry[] = notes
      .filter(n => n.name !== '.gitkeep')
      .map(({ folderName, ...rest }) => {
        // If this note was being edited locally while the sync was in flight and
        // the incoming content differs, keep the unsaved local copy (still dirty)
        // rather than clobbering it. Equal content means nothing was lost.
        const local = dirtyByKey.get(`${folderName ?? ''} ${rest.name}`)
        const preserve = local && local.content !== rest.content
        return {
          ...rest,
          content: preserve ? local.content : rest.content,
          updatedAt: preserve ? local.updatedAt : rest.updatedAt,
          dirty: preserve ? true : rest.dirty,
          id: nanoid(),
          folderId: folderName ? idByName.get(folderName)! : null,
        }
      })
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

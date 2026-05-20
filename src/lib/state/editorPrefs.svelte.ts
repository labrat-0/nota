// Editor preferences — visible word/char count in the status bar, scroll
// sync between editor and preview, tab size, and active keybinding scheme.
// Persisted to localStorage so the choices survive reloads.

export type Keymap = 'default' | 'vim';

export interface EditorPrefs {
  wordCount: boolean;
  charCount: boolean;
  scrollSync: boolean;
  tabSize: number;
  keymap: Keymap;
}

const STORAGE_KEY = 'nota-editor-prefs';

const DEFAULTS: EditorPrefs = {
  wordCount: true,
  charCount: true,
  scrollSync: true,
  tabSize: 4,
  keymap: 'default',
};

function load(): EditorPrefs {
  if (typeof localStorage === 'undefined') return { ...DEFAULTS };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<EditorPrefs>;
    return {
      wordCount: parsed.wordCount ?? DEFAULTS.wordCount,
      charCount: parsed.charCount ?? DEFAULTS.charCount,
      scrollSync: parsed.scrollSync ?? DEFAULTS.scrollSync,
      tabSize: parsed.tabSize ?? DEFAULTS.tabSize,
      keymap: parsed.keymap === 'vim' ? 'vim' : 'default',
    };
  } catch {
    return { ...DEFAULTS };
  }
}

const _prefs = $state<EditorPrefs>(load());

function persist() {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      wordCount: _prefs.wordCount,
      charCount: _prefs.charCount,
      scrollSync: _prefs.scrollSync,
      tabSize: _prefs.tabSize,
      keymap: _prefs.keymap,
    }),
  );
}

export const editorPrefs = {
  get wordCount() { return _prefs.wordCount; },
  get charCount() { return _prefs.charCount; },
  get scrollSync() { return _prefs.scrollSync; },
  get tabSize() { return _prefs.tabSize; },
  get keymap() { return _prefs.keymap; },

  setWordCount(v: boolean) { _prefs.wordCount = v; persist(); },
  setCharCount(v: boolean) { _prefs.charCount = v; persist(); },
  setScrollSync(v: boolean) { _prefs.scrollSync = v; persist(); },
  setTabSize(v: number) {
    _prefs.tabSize = Number.isFinite(v) && v > 0 ? Math.floor(v) : DEFAULTS.tabSize;
    persist();
  },
  setKeymap(v: Keymap) { _prefs.keymap = v === 'vim' ? 'vim' : 'default'; persist(); },
};

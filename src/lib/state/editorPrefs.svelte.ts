// Editor preferences — visible word/char count in the status bar, scroll
// sync between editor and preview, tab size, and active keybinding scheme.
// Persisted to localStorage so the choices survive reloads.

import { loadJSON, saveJSON } from '$lib/utils/storage';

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
  const parsed = loadJSON<Partial<EditorPrefs>>(STORAGE_KEY, {});
  return {
    wordCount: parsed.wordCount ?? DEFAULTS.wordCount,
    charCount: parsed.charCount ?? DEFAULTS.charCount,
    scrollSync: parsed.scrollSync ?? DEFAULTS.scrollSync,
    tabSize: parsed.tabSize ?? DEFAULTS.tabSize,
    keymap: parsed.keymap === 'vim' ? 'vim' : 'default',
  };
}

const _prefs = $state<EditorPrefs>(load());

function persist() {
  saveJSON(STORAGE_KEY, {
    wordCount: _prefs.wordCount,
    charCount: _prefs.charCount,
    scrollSync: _prefs.scrollSync,
    tabSize: _prefs.tabSize,
    keymap: _prefs.keymap,
  });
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

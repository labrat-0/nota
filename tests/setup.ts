import '@testing-library/jest-dom';
import 'fake-indexeddb/auto';
import { afterEach } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';

// jsdom does not expose a usable localStorage under an opaque origin, so the
// state suites (which call localStorage.clear()) need an in-memory shim.
if (typeof globalThis.localStorage === 'undefined') {
  const store = new Map<string, string>();
  const localStorageShim: Storage = {
    get length() { return store.size; },
    clear: () => store.clear(),
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => { store.delete(k); },
    setItem: (k: string, v: string) => { store.set(k, String(v)); },
  };
  globalThis.localStorage = localStorageShim;
}

// Each test gets a fresh IndexedDB so persisted workspaces don't leak between
// cases (mirrors the localStorage.clear() the suites already do).
afterEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

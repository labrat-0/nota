import '@testing-library/jest-dom';
import 'fake-indexeddb/auto';
import { afterEach } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';

// Each test gets a fresh IndexedDB so persisted workspaces don't leak between
// cases (mirrors the localStorage.clear() the suites already do).
afterEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

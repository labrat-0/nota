import { loadJSON, saveJSON } from '$lib/utils/storage';

// Per-device folder UI state: which folders are expanded. Folders are COLLAPSED
// by default, so we store the (smaller) set of expanded folder names. Keyed by
// name — not id — because folder ids are regenerated on every sync rebuild,
// while names are stable and travel across devices.
const KEY = 'nota-folder-ui';

type Persisted = { expanded: string[] };

const _ui = $state<{ expanded: Set<string> }>({
  expanded: new Set(loadJSON<Persisted>(KEY, { expanded: [] }).expanded),
});

function persist() {
  saveJSON(KEY, { expanded: [..._ui.expanded] });
}

export const folderUi = {
  isExpanded(name: string): boolean {
    return _ui.expanded.has(name);
  },

  toggle(name: string) {
    const next = new Set(_ui.expanded);
    if (next.has(name)) next.delete(name);
    else next.add(name);
    _ui.expanded = next;
    persist();
  },

  // True when at least one of the given folders is expanded — drives the
  // collapse-all / expand-all toggle label.
  anyExpanded(names: string[]): boolean {
    return names.some((n) => _ui.expanded.has(n));
  },

  // Expand or collapse every named folder at once.
  setAll(names: string[], expanded: boolean) {
    _ui.expanded = expanded ? new Set(names) : new Set();
    persist();
  },
};

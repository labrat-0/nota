// Workspace layout — pane visibility plus collapsible sidebar sections.
// Sidebar section open/closed state is persisted to localStorage so the
// sidebar looks the same on next load.

import { loadJSON, saveJSON } from '$lib/utils/storage';

export type SidebarSection = 'services' | 'importFrom' | 'saveTo' | 'documents';

const SECTION_STORAGE_KEY = 'nota-sidebar-sections';

const SECTION_DEFAULTS: Record<SidebarSection, boolean> = {
  services: true,
  importFrom: false,
  saveTo: false,
  documents: true,
};

function loadSections(): Record<SidebarSection, boolean> {
  const parsed = loadJSON<Partial<Record<SidebarSection, boolean>>>(SECTION_STORAGE_KEY, {});
  return {
    services: parsed.services ?? SECTION_DEFAULTS.services,
    importFrom: parsed.importFrom ?? SECTION_DEFAULTS.importFrom,
    saveTo: parsed.saveTo ?? SECTION_DEFAULTS.saveTo,
    documents: parsed.documents ?? SECTION_DEFAULTS.documents,
  };
}

const _layout = $state<{
  sidebarOpen: boolean;
  previewOpen: boolean;
  activePane: 'files' | 'edit' | 'preview';
  sectionOpen: Record<SidebarSection, boolean>;
}>({
  sidebarOpen: true,
  previewOpen: true,
  activePane: 'edit',
  sectionOpen: loadSections(),
});

function persistSections() {
  saveJSON(SECTION_STORAGE_KEY, _layout.sectionOpen);
}

export const layout = {
  get sidebarOpen() { return _layout.sidebarOpen; },
  get previewOpen() { return _layout.previewOpen; },
  get activePane() { return _layout.activePane; },
  get sectionOpen() { return _layout.sectionOpen; },
  toggleSidebar() { _layout.sidebarOpen = !_layout.sidebarOpen; },
  togglePreview() { _layout.previewOpen = !_layout.previewOpen; },
  setActivePane(pane: 'files' | 'edit' | 'preview') { _layout.activePane = pane; },
  toggleSection(section: SidebarSection) {
    _layout.sectionOpen[section] = !_layout.sectionOpen[section];
    persistSections();
  },
};

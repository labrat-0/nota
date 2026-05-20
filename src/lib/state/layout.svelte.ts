// Workspace layout — pane visibility plus collapsible sidebar sections.
// Sidebar section open/closed state is persisted to localStorage so the
// sidebar looks the same on next load.

export type SidebarSection = 'services' | 'importFrom' | 'saveTo' | 'documents';

const SECTION_STORAGE_KEY = 'nota-sidebar-sections';

const SECTION_DEFAULTS: Record<SidebarSection, boolean> = {
  services: true,
  importFrom: false,
  saveTo: false,
  documents: true,
};

function loadSections(): Record<SidebarSection, boolean> {
  if (typeof localStorage === 'undefined') return { ...SECTION_DEFAULTS };
  try {
    const raw = localStorage.getItem(SECTION_STORAGE_KEY);
    if (!raw) return { ...SECTION_DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<Record<SidebarSection, boolean>>;
    return {
      services: parsed.services ?? SECTION_DEFAULTS.services,
      importFrom: parsed.importFrom ?? SECTION_DEFAULTS.importFrom,
      saveTo: parsed.saveTo ?? SECTION_DEFAULTS.saveTo,
      documents: parsed.documents ?? SECTION_DEFAULTS.documents,
    };
  } catch {
    return { ...SECTION_DEFAULTS };
  }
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
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(SECTION_STORAGE_KEY, JSON.stringify(_layout.sectionOpen));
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

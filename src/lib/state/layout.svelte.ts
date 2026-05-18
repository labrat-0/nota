const _layout = $state<{
  sidebarOpen: boolean;
  previewOpen: boolean;
  activePane: 'files' | 'edit' | 'preview';
}>({
  sidebarOpen: true,
  previewOpen: true,
  activePane: 'edit',
});

export const layout = {
  get sidebarOpen() { return _layout.sidebarOpen; },
  get previewOpen() { return _layout.previewOpen; },
  get activePane() { return _layout.activePane; },
  toggleSidebar() { _layout.sidebarOpen = !_layout.sidebarOpen; },
  togglePreview() { _layout.previewOpen = !_layout.previewOpen; },
  setActivePane(pane: 'files' | 'edit' | 'preview') { _layout.activePane = pane; },
};

const _layout = $state({ sidebarOpen: true, previewOpen: true });

export const layout = {
  get sidebarOpen() { return _layout.sidebarOpen; },
  get previewOpen() { return _layout.previewOpen; },
  toggleSidebar() { _layout.sidebarOpen = !_layout.sidebarOpen; },
  togglePreview() { _layout.previewOpen = !_layout.previewOpen; },
};

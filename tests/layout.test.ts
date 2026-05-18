import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('layout state', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('starts with both panes open', async () => {
    const { layout } = await import('$lib/state/layout.svelte');
    expect(layout.sidebarOpen).toBe(true);
    expect(layout.previewOpen).toBe(true);
  });

  it('toggleSidebar flips sidebarOpen', async () => {
    const { layout } = await import('$lib/state/layout.svelte');
    layout.toggleSidebar();
    expect(layout.sidebarOpen).toBe(false);
    layout.toggleSidebar();
    expect(layout.sidebarOpen).toBe(true);
  });

  it('togglePreview flips previewOpen', async () => {
    const { layout } = await import('$lib/state/layout.svelte');
    layout.togglePreview();
    expect(layout.previewOpen).toBe(false);
    layout.togglePreview();
    expect(layout.previewOpen).toBe(true);
  });
});

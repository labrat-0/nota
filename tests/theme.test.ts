import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('theme state', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('defaults to light', async () => {
    const { theme } = await import('$lib/state/theme.svelte');
    expect(theme.dark).toBe(false);
  });

  it('toggles dark mode', async () => {
    const { theme } = await import('$lib/state/theme.svelte');
    theme.toggle();
    expect(theme.dark).toBe(true);
    theme.toggle();
    expect(theme.dark).toBe(false);
  });
});

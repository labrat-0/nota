import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('fsa', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('isFsaSupported returns false when API absent', async () => {
    const { isFsaSupported } = await import('$lib/utils/fsa');
    // jsdom does not have showOpenFilePicker
    expect(isFsaSupported()).toBe(false);
  });

  it('isFsaSupported returns true when API present', async () => {
    vi.stubGlobal('showOpenFilePicker', vi.fn());
    const { isFsaSupported } = await import('$lib/utils/fsa');
    expect(isFsaSupported()).toBe(true);
  });

  it('readFile reads text from a FileSystemFileHandle', async () => {
    const fakeHandle = {
      getFile: vi.fn().mockResolvedValue(new File(['# Hello'], 'test.md', { type: 'text/plain' })),
    } as unknown as FileSystemFileHandle;
    const { readFile } = await import('$lib/utils/fsa');
    const content = await readFile(fakeHandle);
    expect(content).toBe('# Hello');
  });
});

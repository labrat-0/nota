import { describe, it, expect, vi } from 'vitest';

// Canvas/Image don't work under jsdom, so downscaling can't run; the helper
// falls back to keeping the original src, which is what we assert survives.
vi.mock('$lib/utils/image', () => ({
  downscaleToDataUri: vi.fn().mockRejectedValue(new Error('no canvas')),
}));

vi.mock('mammoth', () => ({
  default: {
    convertToHtml: vi.fn().mockResolvedValue({
      value: '<h1>Mocked heading</h1><p>Paragraph.</p><img src="data:image/png;base64,AAAA">',
    }),
  },
}));

describe('docx', () => {
  it('convertDocxToMarkdown returns markdown with the image preserved', async () => {
    const { convertDocxToMarkdown } = await import('$lib/utils/docx');
    const fakeFile = new File([new ArrayBuffer(8)], 'test.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    const result = await convertDocxToMarkdown(fakeFile);
    expect(result).toContain('# Mocked heading');
    expect(result).toContain('![](data:image');
  });

  it('returns empty string on mammoth error', async () => {
    const mammoth = await import('mammoth');
    (mammoth.default.convertToHtml as any).mockRejectedValueOnce(new Error('corrupt'));
    const { convertDocxToMarkdown } = await import('$lib/utils/docx');
    const fakeFile = new File([new ArrayBuffer(8)], 'bad.docx');
    const result = await convertDocxToMarkdown(fakeFile);
    expect(result).toBe('');
  });
});

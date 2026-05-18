import { describe, it, expect, vi } from 'vitest';

vi.mock('mammoth', () => ({
  default: {
    convertToMarkdown: vi.fn().mockResolvedValue({ value: '# Mocked heading\n\nParagraph.' }),
  },
}));

describe('docx', () => {
  it('convertDocxToMarkdown returns markdown string', async () => {
    const { convertDocxToMarkdown } = await import('$lib/utils/docx');
    const fakeFile = new File([new ArrayBuffer(8)], 'test.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    const result = await convertDocxToMarkdown(fakeFile);
    expect(result).toBe('# Mocked heading\n\nParagraph.');
  });

  it('returns empty string on mammoth error', async () => {
    const mammoth = await import('mammoth');
    (mammoth.default.convertToMarkdown as any).mockRejectedValueOnce(new Error('corrupt'));
    const { convertDocxToMarkdown } = await import('$lib/utils/docx');
    const fakeFile = new File([new ArrayBuffer(8)], 'bad.docx');
    const result = await convertDocxToMarkdown(fakeFile);
    expect(result).toBe('');
  });
});

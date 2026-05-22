import { describe, it, expect, vi } from 'vitest';

// Canvas/Image are unavailable under jsdom, so the downscale step can't run;
// the helper keeps the original src, letting us assert the image survives the
// HTML→Markdown conversion.
vi.mock('$lib/utils/image', () => ({
  downscaleToDataUri: vi.fn().mockRejectedValue(new Error('no canvas')),
}));

describe('htmlToMarkdown', () => {
  it('converts headings, bold and lists', async () => {
    const { htmlToMarkdown } = await import('$lib/utils/html2md');
    const md = await htmlToMarkdown(
      '<h1>Title</h1><p>Some <strong>bold</strong> text.</p><ul><li>one</li><li>two</li></ul>'
    );
    expect(md).toContain('# Title');
    expect(md).toContain('**bold**');
    expect(md).toMatch(/-\s+one/);
    expect(md).toMatch(/-\s+two/);
  });

  it('preserves an inline data-URI image', async () => {
    const { htmlToMarkdown } = await import('$lib/utils/html2md');
    const md = await htmlToMarkdown(
      '<p>before</p><img src="data:image/png;base64,AAAA" alt="pic"><p>after</p>'
    );
    expect(md).toContain('![pic](data:image/png;base64,AAAA)');
  });
});

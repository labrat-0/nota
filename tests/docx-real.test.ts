// @vitest-environment node
import { describe, it, expect } from 'vitest';
import mammoth from 'mammoth';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// Real conversion guard — NO mammoth mock (deliberately separate from
// docx.test.ts, whose module-level vi.mock would otherwise apply). This
// exercises mammoth's actual docx→markdown pipeline against a committed
// .docx fixture — the layer that broke when mammoth changed its image API
// and the all-mock suite missed it.
//
// Uses mammoth's `buffer` input (the Node build's supported entry point;
// the browser build the app ships accepts arrayBuffer). docx.ts's thin
// File→arrayBuffer wrapper is covered by docx.test.ts.
const here = dirname(fileURLToPath(import.meta.url));

describe('docx (real mammoth)', () => {
  it('converts a real .docx fixture to HTML (the layer docx.ts now uses)', async () => {
    const buffer = readFileSync(join(here, 'fixtures', 'sample.docx'));
    const result = await mammoth.convertToHtml({ buffer });
    const html = result.value;
    expect(html.length).toBeGreaterThan(0);
    expect(html).toContain('Sample Heading');
    expect(html).toContain('<strong'); // mammoth emits <strong> for bold
    expect(html).toContain('item one');
  });
});

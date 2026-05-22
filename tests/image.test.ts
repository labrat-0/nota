import { describe, it, expect } from 'vitest';
import { buildDocWithImage } from '../src/lib/utils/image';

const URI = 'data:image/webp;base64,AAAA';

describe('buildDocWithImage', () => {
  it('inserts a reference-style image at the cursor', () => {
    const { doc, cursor } = buildDocWithImage('Hello world', 5, 5, URI, 'img-1');
    expect(doc.startsWith('Hello![image][img-1] world')).toBe(true);
    expect(doc).toContain('![image][img-1]');
    expect(cursor).toBe(5 + '![image][img-1]'.length);
  });

  it('appends an Images section with the definition when none exists', () => {
    const { doc } = buildDocWithImage('Body text', 9, 9, URI, 'img-1');
    expect(doc).toContain('\n## Images\n');
    expect(doc).toContain(`[img-1]: ${URI}`);
  });

  it('reuses the existing Images section for a second image', () => {
    const first = buildDocWithImage('Body', 4, 4, URI, 'img-1').doc;
    const second = buildDocWithImage(first, 4, 4, 'data:image/webp;base64,BBBB', 'img-2').doc;
    expect(second.match(/## Images/g)?.length).toBe(1);
    expect(second).toContain('[img-1]: ' + URI);
    expect(second).toContain('[img-2]: data:image/webp;base64,BBBB');
  });

  it('replaces the selection range with the reference', () => {
    const { doc } = buildDocWithImage('abcXYZdef', 3, 6, URI, 'img-1');
    expect(doc.startsWith('abc![image][img-1]def')).toBe(true);
    expect(doc).not.toContain('XYZ');
  });
});

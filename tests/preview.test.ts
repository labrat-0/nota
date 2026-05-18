import { describe, it, expect } from 'vitest';
import { marked } from 'marked';

describe('marked rendering', () => {
  it('renders heading', () => {
    const html = marked.parse('# Hello') as string;
    expect(html).toContain('<h1>Hello</h1>');
  });

  it('renders bold', () => {
    const html = marked.parse('**bold**') as string;
    expect(html).toContain('<strong>bold</strong>');
  });

  it('renders code block', () => {
    const html = marked.parse('```js\nconst x = 1;\n```') as string;
    expect(html).toContain('<code');
    expect(html).toContain('const x = 1;');
  });
});

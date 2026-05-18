import { describe, it, expect } from 'vitest';
import { templates } from '$lib/templates/index';

describe('templates', () => {
  it('exports array of 5 templates', () => {
    expect(templates).toHaveLength(5);
  });

  it('each template has id, name, content', () => {
    for (const t of templates) {
      expect(typeof t.id).toBe('string');
      expect(typeof t.name).toBe('string');
      expect(typeof t.content).toBe('string');
      expect(t.content.length).toBeGreaterThan(0);
    }
  });

  it('ids are unique', () => {
    const ids = templates.map(t => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has readme, blog, spec, resume, meeting templates', () => {
    const ids = templates.map(t => t.id);
    expect(ids).toContain('readme');
    expect(ids).toContain('blog');
    expect(ids).toContain('spec');
    expect(ids).toContain('resume');
    expect(ids).toContain('meeting');
  });
});

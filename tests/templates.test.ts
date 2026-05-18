import { describe, it, expect } from 'vitest';
import { templates, CATEGORIES } from '$lib/templates/index';

describe('templates', () => {
  it('exports at least 15 templates', () => {
    expect(templates.length).toBeGreaterThanOrEqual(15);
  });

  it('each template has id, name, category, icon, content', () => {
    for (const t of templates) {
      expect(typeof t.id).toBe('string');
      expect(typeof t.name).toBe('string');
      expect(typeof t.category).toBe('string');
      expect(typeof t.icon).toBe('string');
      expect(typeof t.content).toBe('string');
      expect(t.content.length).toBeGreaterThan(0);
    }
  });

  it('ids are unique', () => {
    const ids = templates.map(t => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('all templates have valid categories', () => {
    const validCategories = CATEGORIES.map(c => c.id);
    for (const t of templates) {
      expect(validCategories).toContain(t.category);
    }
  });

  it('has templates in all 4 categories', () => {
    const cats = new Set(templates.map(t => t.category));
    expect(cats.has('writing')).toBe(true);
    expect(cats.has('ai')).toBe(true);
    expect(cats.has('github')).toBe(true);
    expect(cats.has('dev')).toBe(true);
  });
});

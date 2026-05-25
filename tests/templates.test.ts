import { describe, it, expect } from 'vitest';
import { marked } from 'marked';
import { templates, CATEGORIES } from '$lib/templates/index';

marked.use({ async: false });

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

  it('has templates in every category', () => {
    const cats = new Set(templates.map(t => t.category));
    for (const c of CATEGORIES) {
      expect(cats.has(c.id), `no templates in category ${c.id}`).toBe(true);
    }
  });

  // Render-safety: each template must round-trip through the same renderer the
  // preview pane uses without breaking. Catches unbalanced code fences (a stray
  // fence inside the JS backtick literal) and stray "undefined" interpolations.
  it('every template has balanced code fences', () => {
    for (const t of templates) {
      const fences = (t.content.match(/```/g) ?? []).length;
      expect(fences % 2, `unbalanced fences in ${t.id}`).toBe(0);
    }
  });

  it('every template renders without throwing or emitting "undefined"', () => {
    for (const t of templates) {
      const html = marked.parse(t.content) as string;
      expect(html.length, `empty render for ${t.id}`).toBeGreaterThan(0);
      expect(html.includes('undefined'), `"undefined" in ${t.id}`).toBe(false);
    }
  });
});

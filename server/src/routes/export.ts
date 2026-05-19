import { Hono } from 'hono';
import { spawnSync } from 'child_process';
import type { AppVariables } from '../types';
import { jwtMiddleware } from '../middleware/jwt';
import { getUserByGithubId } from '../db/schema';

export function exportRoutes(): Hono<{ Variables: AppVariables }> {
  const app = new Hono<{ Variables: AppVariables }>();

  app.post('/', jwtMiddleware, async (c) => {
    const { sub } = c.get('user')!;
    const db = c.get('db')!;
    const user = getUserByGithubId(db, Number(sub));
    if (!user) return c.json({ error: 'unauthorized' }, 401);

    if ((user.plan ?? 'free') !== 'pro') {
      return c.json({ error: 'pro_required' }, 403);
    }

    interface ExportBody {
      content?: string;
      format?: string;
    }

    let body: ExportBody;
    try {
      body = await c.req.json() as ExportBody;
    } catch {
      return c.json({ error: 'invalid_json' }, 400);
    }

    const { content, format } = body;

    if (!content || typeof content !== 'string') {
      return c.json({ error: 'missing_content' }, 400);
    }

    if (!format || !['html', 'docx', 'epub', 'rst'].includes(format)) {
      return c.json({ error: 'invalid_format' }, 400);
    }

    try {
      const args = ['--from', 'markdown', '--to', format];
      if (format === 'html') {
        args.push('--standalone');
      }

      const result = spawnSync('pandoc', args, {
        input: content,
        encoding: 'utf-8',
        timeout: 10000,
      });

      if (result.error) {
        throw result.error;
      }

      if (result.status !== 0) {
        throw new Error(`pandoc exited with code ${result.status}: ${result.stderr}`);
      }

      const mimeTypes: Record<string, string> = {
        html: 'text/html; charset=utf-8',
        docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        epub: 'application/epub+zip',
        rst: 'text/plain; charset=utf-8',
      };

      c.header('Content-Type', mimeTypes[format]);
      c.header('Content-Disposition', `attachment; filename="export.${format}"`);

      return c.body(result.stdout);
    } catch (err) {
      console.error('Pandoc error:', err);
      return c.json(
        { error: 'export_failed', message: err instanceof Error ? err.message : 'unknown' },
        400
      );
    }
  });

  return app;
}

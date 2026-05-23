import { Hono } from 'hono';
import { spawnSync } from 'child_process';
import type { AppVariables } from '../types';
import { jwtMiddleware, userMiddleware } from '../middleware/jwt';

// Cap on submitted markdown — Pandoc runs as a subprocess, so reject oversized
// payloads before spawning anything.
const MAX_CONTENT_BYTES = 2_000_000;

// Per-user fixed-window rate limit (in-memory). Pandoc is CPU-bound; this caps
// how often a single account can spawn it.
const RATE_LIMIT = 20;
const WINDOW_MS = 60_000;
const hits = new Map<string, { count: number; resetAt: number }>();

function rateLimited(userId: string): boolean {
  const now = Date.now();
  const entry = hits.get(userId);
  if (!entry || now > entry.resetAt) {
    hits.set(userId, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT;
}

export function exportRoutes(): Hono<{ Variables: AppVariables }> {
  const app = new Hono<{ Variables: AppVariables }>();

  app.post('/', jwtMiddleware, userMiddleware, async (c) => {
    interface ExportBody {
      content?: string;
      format?: string;
    }

    const userId = String(c.get('dbUser')!.id);
    if (rateLimited(userId)) {
      return c.json({ error: 'rate_limited' }, 429);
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

    if (Buffer.byteLength(content, 'utf-8') > MAX_CONTENT_BYTES) {
      return c.json({ error: 'content_too_large' }, 413);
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

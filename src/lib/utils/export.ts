// src/lib/utils/export.ts

import { auth } from '$lib/state/auth.svelte';

export type ExportFormat = 'html' | 'docx' | 'epub' | 'rst';

export class ExportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ExportError';
  }
}

const FORMAT_MIME_TYPES: Record<ExportFormat, string> = {
  html: 'text/html',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  epub: 'application/epub+zip',
  rst: 'text/plain',
};

const FORMAT_EXTENSIONS: Record<ExportFormat, string> = {
  html: '.html',
  docx: '.docx',
  epub: '.epub',
  rst: '.rst',
};

export async function exportToFormat(
  content: string,
  format: ExportFormat,
  filename: string
): Promise<void> {
  const mimeType = FORMAT_MIME_TYPES[format];
  const ext = FORMAT_EXTENSIONS[format];

  const token = auth.getToken();
  if (!token) throw new ExportError('Sign in to export to this format');

  try {
    const res = await fetch(`${auth.apiBase}/export`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ content, format }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({})) as { error?: string };
      throw new ExportError(body.error ?? `Export failed: ${res.status}`);
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.replace(/\.\w+$/, '') + ext;
    a.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    if (err instanceof ExportError) throw err;
    throw new ExportError(err instanceof Error ? err.message : 'Unknown error');
  }
}

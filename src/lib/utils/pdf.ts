// Client-side PDF export via the browser's print dialog.
// Renders markdown to HTML in a hidden iframe, sets a print stylesheet,
// then triggers print. The user picks "Save as PDF" as the destination.
//
// No server / engine dependency — works offline. The print dialog's default
// filename comes from the iframe document's <title>.

import { marked } from 'marked';

export class PdfError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PdfError';
  }
}

const PRINT_CSS = `
  @page { margin: 0.75in; }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    color: #111;
    background: #fff;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 11pt;
    line-height: 1.55;
  }
  body { padding: 0; }
  h1, h2, h3, h4, h5, h6 { line-height: 1.25; margin: 1.4em 0 0.55em; page-break-after: avoid; }
  h1 { font-size: 1.9em; }
  h2 { font-size: 1.5em; border-bottom: 1px solid #ddd; padding-bottom: 0.15em; }
  h3 { font-size: 1.25em; }
  p, ul, ol, blockquote, pre, table { margin: 0 0 0.85em; }
  a { color: #0a58ca; text-decoration: underline; }
  code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.92em;
    background: #f3f3f3;
    padding: 0.1em 0.35em;
    border-radius: 3px;
  }
  pre {
    background: #f6f8fa;
    border: 1px solid #e5e7eb;
    border-radius: 5px;
    padding: 0.7em 0.9em;
    overflow-x: auto;
    page-break-inside: avoid;
  }
  pre code { background: none; padding: 0; }
  blockquote {
    border-left: 3px solid #d0d7de;
    padding: 0.1em 0.9em;
    color: #555;
    margin-left: 0;
  }
  table { border-collapse: collapse; width: 100%; page-break-inside: avoid; }
  th, td { border: 1px solid #ddd; padding: 0.4em 0.6em; text-align: left; }
  th { background: #f6f8fa; }
  img { max-width: 100%; height: auto; }
  ul, ol { padding-left: 1.5em; }
`;

function buildDocument(title: string, body: string): string {
  // Escape only the title (it goes into <title>); the body is rendered HTML
  // from marked, which we trust because it came from the user's own content.
  const safeTitle = title.replace(/[<>&]/g, (c) =>
    c === '<' ? '&lt;' : c === '>' ? '&gt;' : '&amp;',
  );
  return `<!doctype html>
<html><head>
<meta charset="utf-8">
<title>${safeTitle}</title>
<style>${PRINT_CSS}</style>
</head><body>${body}</body></html>`;
}

export async function exportAsPdf(content: string, filename: string): Promise<void> {
  if (typeof window === 'undefined') {
    throw new PdfError('PDF export is only available in the browser.');
  }

  const baseName = filename.replace(/\.\w+$/, '');
  let html: string;
  try {
    marked.use({ async: false });
    html = marked.parse(content) as string;
  } catch (err) {
    throw new PdfError(err instanceof Error ? err.message : 'Failed to render markdown');
  }

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  document.body.appendChild(iframe);

  const cleanup = () => {
    // Defer removal so the print dialog has time to read the document.
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 1000);
  };

  await new Promise<void>((resolve, reject) => {
    iframe.onload = () => {
      try {
        const win = iframe.contentWindow;
        if (!win) throw new PdfError('Could not access print frame.');
        win.focus();
        win.print();
        resolve();
      } catch (err) {
        reject(err instanceof PdfError ? err : new PdfError('Print dialog failed.'));
      }
    };
    iframe.onerror = () => reject(new PdfError('Failed to load print frame.'));
    iframe.srcdoc = buildDocument(baseName, html);
  }).finally(cleanup);
}

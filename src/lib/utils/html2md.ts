// Convert HTML to Markdown, embedding images as base64 data URIs. Shared by the
// .docx importer (mammoth produces HTML with inline base64 images) and the
// editor's rich-paste handler (clipboard text/html from Word / Google Docs /
// web carries <img src=…>).

import TurndownService from 'turndown';
import { downscaleToDataUri } from './image';

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
});

// Best-effort: pull each image into a downscaled base64 data URI so the markdown
// is self-contained and portable. fetch() handles both data: and http(s): URLs;
// on any failure (CORS, non-image, canvas unavailable) the original src is kept.
async function inlineImages(doc: Document): Promise<void> {
  await Promise.all(
    Array.from(doc.querySelectorAll('img')).map(async (img) => {
      const src = img.getAttribute('src');
      if (!src) return;
      try {
        const blob = await (await fetch(src)).blob();
        if (!blob.type.startsWith('image/')) return;
        img.setAttribute('src', await downscaleToDataUri(blob));
      } catch {
        // keep original src
      }
    })
  );
}

export async function htmlToMarkdown(html: string): Promise<string> {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  await inlineImages(doc);
  return turndown.turndown(doc.body.innerHTML).trim();
}

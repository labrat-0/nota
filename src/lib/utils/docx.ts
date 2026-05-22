import mammoth from 'mammoth';
import { htmlToMarkdown } from './html2md';

export async function convertDocxToMarkdown(file: File): Promise<string> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    // mammoth's markdown output is deprecated and drops images. Convert to HTML
    // (its default image handler inlines images as base64) then HTML→Markdown,
    // which preserves images as embedded data URIs.
    const result = await mammoth.convertToHtml({ arrayBuffer });
    return htmlToMarkdown(result.value);
  } catch {
    return '';
  }
}

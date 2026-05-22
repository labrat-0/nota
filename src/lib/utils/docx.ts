import mammoth from 'mammoth';

export async function convertDocxToMarkdown(file: File): Promise<string> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    // mammoth's default image handler inlines images as base64 data URIs.
    const result = await mammoth.convertToMarkdown({ arrayBuffer });
    return result.value;
  } catch {
    return '';
  }
}

import mammoth from 'mammoth';

export async function convertDocxToMarkdown(file: File): Promise<string> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.convertToMarkdown({ arrayBuffer });
    return result.value;
  } catch {
    return '';
  }
}

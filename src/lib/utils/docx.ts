import mammoth from 'mammoth';

export async function convertDocxToMarkdown(file: File): Promise<string> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.convertToMarkdown(
      { arrayBuffer },
      {
        convertImage: (image: { read(enc: string): Promise<string>; contentType: string }) =>
          image.read('base64').then((b64) => ({
            src: `data:${image.contentType};base64,${b64}`,
          })),
      }
    );
    return result.value;
  } catch {
    return '';
  }
}

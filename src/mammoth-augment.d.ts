// mammoth 1.12 ships convertToMarkdown at runtime but omits it from its type
// definitions. Augment the module namespace so callers type-check.
declare module 'mammoth' {
  export function convertToMarkdown(
    input: { arrayBuffer: ArrayBuffer } | { buffer: Buffer | Uint8Array } | { path: string }
  ): Promise<{ value: string; messages: unknown[] }>;
}

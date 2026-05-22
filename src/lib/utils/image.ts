// Embed pasted/dropped images into the markdown doc as reference-style images:
// the body gets `![image][ref]` and the base64 data is collected at the bottom
// under a `## Images` section, keeping the document self-contained and portable.

const MAX_EDGE = 1280;
const WEBP_QUALITY = 0.8;

// Downscale an image blob to a base64 data URI (WebP when supported, else the
// browser falls back to PNG). Longest side capped at MAX_EDGE.
export function downscaleToDataUri(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) { reject(new Error('Canvas unavailable')); return; }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/webp', WEBP_QUALITY));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not load image')); };
    img.src = url;
  });
}

// Pure: insert a reference-style image at [from,to) and ensure its data
// definition lives under a trailing `## Images` section. Returns the new full
// document and the cursor position just after the inserted reference.
export function buildDocWithImage(
  doc: string,
  from: number,
  to: number,
  dataUri: string,
  ref: string,
): { doc: string; cursor: number } {
  const marker = `![image][${ref}]`;
  let body = doc.slice(0, from) + marker + doc.slice(to);
  const cursor = from + marker.length;

  const def = `[${ref}]: ${dataUri}`;
  if (/\n## Images\b/.test(body)) {
    // Append the definition at the end (under the existing section).
    body = body.replace(/\s*$/, '') + `\n${def}\n`;
  } else {
    body = body.replace(/\s*$/, '') + `\n\n## Images\n\n${def}\n`;
  }

  return { doc: body, cursor };
}

// Application-layer encryption for OAuth tokens stored in SQLite. AES-256-GCM
// with a key from the TOKEN_ENC_KEY env var (base64-encoded 32 bytes).
//
// If no valid key is configured, both functions are no-ops (store/return
// plaintext) so the server still boots — encryption activates once the secret
// is set. Stored values are tagged "v1:" so legacy plaintext rows decrypt
// transparently and get re-encrypted on their next write.

import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

function key(): Buffer | null {
  const k = process.env.TOKEN_ENC_KEY;
  if (!k) return null;
  const buf = Buffer.from(k, 'base64');
  return buf.length === 32 ? buf : null;
}

export function encryptSecret(plain: string | null): string | null {
  if (plain == null) return plain;
  const k = key();
  if (!k) return plain;
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', k, iv);
  const ct = Buffer.concat([cipher.update(plain, 'utf-8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('base64')}:${tag.toString('base64')}:${ct.toString('base64')}`;
}

export function decryptSecret(stored: string | null): string | null {
  if (stored == null || !stored.startsWith('v1:')) return stored;
  const k = key();
  if (!k) return stored;
  const [, ivB64, tagB64, ctB64] = stored.split(':');
  const decipher = createDecipheriv('aes-256-gcm', k, Buffer.from(ivB64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  return Buffer.concat([
    decipher.update(Buffer.from(ctB64, 'base64')),
    decipher.final(),
  ]).toString('utf-8');
}

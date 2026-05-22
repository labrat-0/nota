// Frontend client for the server's /cloud/:provider endpoints.
// Browser hits the server, server proxies to Dropbox / Drive / OneDrive /
// Bitbucket — no provider SDKs in the bundle.

import { auth, type CloudProvider } from '$lib/state/auth.svelte';

export class CloudError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = 'CloudError';
    this.status = status;
  }
}

export interface CloudFile {
  name: string;
  path: string;
  modified: number;
}

function headers(): Record<string, string> {
  const token = auth.getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// Mint a one-shot launch URL on the server (JWT travels only in the
// Authorization header), then return the URL the browser should navigate
// to. The launch token in the returned URL is opaque, single-use, and
// expires in ~60 s.
export async function beginLink(provider: CloudProvider): Promise<string> {
  const res = await fetch(`${auth.apiBase}/cloud/${provider}/link-token`, {
    method: 'POST',
    headers: headers(),
  });
  if (!res.ok) throw new CloudError(await errMsg(res), res.status);
  const body = await res.json() as { url?: string };
  if (!body.url) throw new CloudError('Server did not return a launch URL');
  return body.url;
}

export async function listFiles(
  provider: CloudProvider,
  opts: { repo?: string; branch?: string } = {},
): Promise<{ files?: CloudFile[]; repos?: string[] }> {
  const url = new URL(`${auth.apiBase}/cloud/${provider}/list`);
  if (opts.repo) url.searchParams.set('repo', opts.repo);
  if (opts.branch) url.searchParams.set('branch', opts.branch);
  const res = await fetch(url, { headers: headers() });
  if (!res.ok) throw new CloudError(await errMsg(res), res.status);
  return res.json();
}

export async function downloadFile(
  provider: CloudProvider,
  path: string,
  opts: { repo?: string; branch?: string } = {},
): Promise<string> {
  const url = new URL(`${auth.apiBase}/cloud/${provider}/file`);
  url.searchParams.set('path', path);
  if (opts.repo) url.searchParams.set('repo', opts.repo);
  if (opts.branch) url.searchParams.set('branch', opts.branch);
  const res = await fetch(url, { headers: headers() });
  if (!res.ok) throw new CloudError(await errMsg(res), res.status);
  const body = await res.json() as { content?: string };
  return body.content ?? '';
}

export async function uploadFile(
  provider: CloudProvider,
  filename: string,
  content: string,
  opts: { repo?: string; branch?: string; message?: string } = {},
): Promise<void> {
  const res = await fetch(`${auth.apiBase}/cloud/${provider}/file`, {
    method: 'PUT',
    headers: headers(),
    body: JSON.stringify({ filename, content, ...opts }),
  });
  if (!res.ok) throw new CloudError(await errMsg(res), res.status);
}

export async function unlink(provider: CloudProvider): Promise<void> {
  const res = await fetch(`${auth.apiBase}/cloud/${provider}/link`, {
    method: 'DELETE',
    headers: headers(),
  });
  if (!res.ok) throw new CloudError(await errMsg(res), res.status);
}

async function errMsg(res: Response): Promise<string> {
  try {
    const body = await res.json() as { error?: string; message?: string };
    if (res.status === 413 || body.error === 'content_too_large') {
      return 'File too large for cloud upload (limit 10 MB). Trim images or split the note.';
    }
    if (body.error === 'reauth_required') return 'Session expired — re-link this service in the Sidebar.';
    if (body.error === 'not_connected') return 'Connect this service in the Sidebar first.';
    if (body.error === 'provider_not_configured') return 'This provider is not enabled on the server yet.';
    if (body.error === 'invalid_repo') return 'Repo must look like workspace/repo.';
    return body.message || body.error || `HTTP ${res.status}`;
  } catch {
    return `HTTP ${res.status}`;
  }
}

export const CLOUD_PROVIDERS: CloudProvider[] = ['dropbox', 'google', 'onedrive', 'bitbucket'];

export const PROVIDER_LABELS: Record<CloudProvider, string> = {
  dropbox: 'Dropbox',
  google: 'Google Drive',
  onedrive: 'OneDrive',
  bitbucket: 'Bitbucket',
};

export const PROVIDER_ICONS: Record<CloudProvider, string> = {
  dropbox: '📦',
  google: '🟢',
  onedrive: '☁️',
  bitbucket: '🪣',
};

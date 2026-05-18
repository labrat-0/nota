import { apiFetch } from '$lib/utils/api';

export class AIError extends Error {
  resetAt?: string;

  constructor(message: string, resetAt?: string) {
    super(message);
    this.name = 'AIError';
    this.resetAt = resetAt;
  }
}

function formatResetDate(resetAt: string): string {
  const d = new Date(resetAt);
  if (Number.isNaN(d.getTime())) return resetAt;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export async function generateFromTemplate(template: string, prompt: string): Promise<string> {
  let res: Response;
  try {
    res = await apiFetch('/ai/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ template, prompt }),
    });
  } catch {
    throw new AIError('Could not reach the AI service. Check your connection.');
  }

  if (res.status === 402) {
    const body = (await res.json().catch(() => ({}))) as { resetAt?: string };
    const reset = body.resetAt ? formatResetDate(body.resetAt) : 'soon';
    throw new AIError(`Out of AI credits — resets ${reset}`, body.resetAt);
  }

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new AIError(body.error === 'ai_failed' ? 'AI generation failed. Try again.' : (body.error ?? `AI request failed: ${res.status}`));
  }

  const body = (await res.json().catch(() => ({}))) as { content?: string };
  if (typeof body.content !== 'string') {
    throw new AIError('AI returned an empty response.');
  }
  return body.content;
}

export async function getCredits(): Promise<{ plan: string; credits: number; resetAt: string }> {
  let res: Response;
  try {
    res = await apiFetch('/ai/credits');
  } catch {
    throw new AIError('Could not reach the AI service.');
  }

  if (!res.ok) {
    throw new AIError(`Could not load credits: ${res.status}`);
  }

  return (await res.json()) as { plan: string; credits: number; resetAt: string };
}

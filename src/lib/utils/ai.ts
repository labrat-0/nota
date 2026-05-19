import { aiconfig, type AIProvider } from '$lib/state/aiconfig.svelte';

export class AIError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AIError';
  }
}

type ProviderShape = 'anthropic' | 'openai-compat';

export interface ProviderInfo {
  shape: ProviderShape;
  baseUrl: string;
  defaultModel: string;
  label: string;
  keyHint: string;
  keyUrl: string;
}

export const PROVIDERS: Record<AIProvider, ProviderInfo> = {
  anthropic: {
    shape: 'anthropic',
    baseUrl: 'https://api.anthropic.com',
    defaultModel: 'claude-haiku-4-5',
    label: 'Anthropic',
    keyHint: 'console.anthropic.com',
    keyUrl: 'https://console.anthropic.com',
  },
  openrouter: {
    shape: 'openai-compat',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'anthropic/claude-3.5-haiku',
    label: 'OpenRouter',
    keyHint: 'openrouter.ai/keys',
    keyUrl: 'https://openrouter.ai/keys',
  },
  openai: {
    shape: 'openai-compat',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    label: 'OpenAI',
    keyHint: 'platform.openai.com/api-keys',
    keyUrl: 'https://platform.openai.com/api-keys',
  },
  custom: {
    shape: 'openai-compat',
    baseUrl: '',
    defaultModel: '',
    label: 'Custom',
    keyHint: 'your provider dashboard',
    keyUrl: '',
  },
};

const SYSTEM_TEMPLATE =
  "You are a markdown document generator. You will be given a markdown template and " +
  "a description of what the user wants. Fill in the template into a complete, " +
  "well-written markdown document that matches the user's request. Output ONLY the " +
  "resulting markdown — no preamble, no explanation, and do not wrap the output in a " +
  "code fence.";

const SYSTEM_SCRATCH =
  "You are a markdown document generator. You will be given a description of what " +
  "the user wants. Produce a complete, well-written markdown document that matches " +
  "the request. Output ONLY the resulting markdown — no preamble, no explanation, " +
  "and do not wrap the output in a code fence.";

function buildTemplateMessage(template: string, prompt: string): string {
  return `Template:\n\n${template}\n\n---\n\nRequest: ${prompt}`;
}

function mapStatusError(status: number): string {
  if (status === 401 || status === 403) return 'Invalid API key';
  if (status === 429) return 'Rate limited by provider';
  return `AI request failed (${status})`;
}

async function callAnthropic(
  baseUrl: string,
  apiKey: string,
  model: string,
  system: string,
  userMessage: string,
): Promise<string> {
  let res: Response;
  try {
    res = await fetch(`${baseUrl}/v1/messages`, {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        system,
        messages: [{ role: 'user', content: userMessage }],
      }),
    });
  } catch {
    throw new AIError('Could not reach the AI provider. Check your connection.');
  }

  if (!res.ok) {
    throw new AIError(mapStatusError(res.status));
  }

  const body = (await res.json().catch(() => ({}))) as {
    content?: Array<{ text?: string }>;
  };
  const text = body.content?.map((c) => c.text ?? '').join('').trim();
  if (!text) throw new AIError('AI returned an empty response.');
  return text;
}

async function callOpenAICompat(
  provider: AIProvider,
  baseUrl: string,
  apiKey: string,
  model: string,
  system: string,
  userMessage: string,
): Promise<string> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    'content-type': 'application/json',
  };
  if (provider === 'openrouter') {
    headers['HTTP-Referer'] = 'https://nota.ratlabs.tech';
    headers['X-Title'] = 'Nota';
  }

  let res: Response;
  try {
    res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: userMessage },
        ],
      }),
    });
  } catch {
    throw new AIError('Could not reach the AI provider. Check your connection.');
  }

  if (!res.ok) {
    throw new AIError(mapStatusError(res.status));
  }

  const body = (await res.json().catch(() => ({}))) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = body.choices?.[0]?.message?.content?.trim();
  if (!text) throw new AIError('AI returned an empty response.');
  return text;
}

async function runGeneration(system: string, userMessage: string): Promise<string> {
  const provider = aiconfig.provider;
  const apiKey = aiconfig.apiKey;
  const model = aiconfig.model;
  const info = PROVIDERS[provider];

  if (!info) throw new AIError('Unknown AI provider.');
  if (!apiKey) throw new AIError('No API key configured. Set one up in Settings.');
  if (!model) throw new AIError('No model configured. Set one up in Settings.');

  const baseUrl = (aiconfig.baseUrl || info.baseUrl).replace(/\/+$/, '');
  if (!baseUrl) throw new AIError('No base URL configured for the custom provider.');

  if (info.shape === 'anthropic') {
    return callAnthropic(baseUrl, apiKey, model, system, userMessage);
  }
  return callOpenAICompat(provider, baseUrl, apiKey, model, system, userMessage);
}

export async function generateFromTemplate(template: string, prompt: string): Promise<string> {
  return runGeneration(SYSTEM_TEMPLATE, buildTemplateMessage(template, prompt));
}

export async function generateDocument(prompt: string): Promise<string> {
  return runGeneration(SYSTEM_SCRATCH, prompt);
}

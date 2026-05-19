export type AIProvider = 'anthropic' | 'openrouter' | 'openai' | 'custom';

export interface AIConfig {
  provider: AIProvider;
  apiKey: string;
  model: string;
  baseUrl: string;
}

const STORAGE_KEY = 'nota-ai-config';

const DEFAULT_CONFIG: AIConfig = {
  provider: 'anthropic',
  apiKey: '',
  model: '',
  baseUrl: '',
};

function loadFromStorage(): AIConfig {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_CONFIG };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CONFIG };
    const parsed = JSON.parse(raw) as Partial<AIConfig>;
    return { ...DEFAULT_CONFIG, ...parsed };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

const _config = $state<AIConfig>(loadFromStorage());

function persist() {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ..._config }));
}

export const aiconfig = {
  get provider() { return _config.provider; },
  get apiKey() { return _config.apiKey; },
  get model() { return _config.model; },
  get baseUrl() { return _config.baseUrl; },

  get isConfigured(): boolean {
    return Boolean(_config.provider && _config.apiKey && _config.model);
  },

  set(partial: Partial<AIConfig>) {
    Object.assign(_config, partial);
    persist();
  },

  clear() {
    Object.assign(_config, DEFAULT_CONFIG);
    persist();
  },
};

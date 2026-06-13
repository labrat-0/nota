import { describe, it, expect, vi, beforeEach } from 'vitest'

// Configurable BYOK config so each test can pick a provider/key/model/baseUrl.
const cfg: { provider: string; apiKey: string; model: string; baseUrl: string } = {
  provider: 'anthropic',
  apiKey: 'sk-test',
  model: 'claude-haiku-4-5',
  baseUrl: '',
}

vi.mock('../src/lib/state/aiconfig.svelte', () => ({
  aiconfig: {
    get provider() { return cfg.provider },
    get apiKey() { return cfg.apiKey },
    get model() { return cfg.model },
    get baseUrl() { return cfg.baseUrl },
  },
}))

const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

function okJson(body: unknown) {
  return { ok: true, status: 200, json: async () => body }
}

beforeEach(() => {
  vi.resetModules()
  mockFetch.mockReset()
  cfg.provider = 'anthropic'
  cfg.apiKey = 'sk-test'
  cfg.model = 'claude-haiku-4-5'
  cfg.baseUrl = ''
})

describe('generateFromTemplate — anthropic shape', () => {
  it('POSTs to /v1/messages with x-api-key and returns concatenated text', async () => {
    mockFetch.mockResolvedValueOnce(okJson({ content: [{ text: '# Doc' }, { text: ' body' }] }))
    const { generateFromTemplate } = await import('../src/lib/utils/ai')

    const out = await generateFromTemplate('TEMPLATE', 'make a doc')

    expect(out).toBe('# Doc body')
    const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('https://api.anthropic.com/v1/messages')
    const headers = options.headers as Record<string, string>
    expect(headers['x-api-key']).toBe('sk-test')
    const sent = JSON.parse(options.body as string)
    expect(sent.model).toBe('claude-haiku-4-5')
    // Template + prompt are both threaded into the user message.
    expect(sent.messages[0].content).toContain('TEMPLATE')
    expect(sent.messages[0].content).toContain('make a doc')
  })
})

describe('generateDocument — openai-compat shape', () => {
  it('POSTs to /chat/completions with Bearer and returns message content', async () => {
    cfg.provider = 'openai'
    cfg.model = 'gpt-4o-mini'
    mockFetch.mockResolvedValueOnce(okJson({ choices: [{ message: { content: 'hello' } }] }))
    const { generateDocument } = await import('../src/lib/utils/ai')

    const out = await generateDocument('write hello')

    expect(out).toBe('hello')
    const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('https://api.openai.com/v1/chat/completions')
    expect((options.headers as Record<string, string>)['Authorization']).toBe('Bearer sk-test')
  })

  it('adds OpenRouter attribution headers for the openrouter provider', async () => {
    cfg.provider = 'openrouter'
    cfg.model = 'anthropic/claude-3.5-haiku'
    mockFetch.mockResolvedValueOnce(okJson({ choices: [{ message: { content: 'x' } }] }))
    const { generateDocument } = await import('../src/lib/utils/ai')

    await generateDocument('hi')

    const headers = (mockFetch.mock.calls[0][1] as RequestInit).headers as Record<string, string>
    expect(headers['HTTP-Referer']).toBe('https://nota.ratlabs.tech')
    expect(headers['X-Title']).toBe('Nota')
  })

  it('uses the user-supplied baseUrl for the custom provider', async () => {
    cfg.provider = 'custom'
    cfg.model = 'local-model'
    cfg.baseUrl = 'https://my.host/v1/'
    mockFetch.mockResolvedValueOnce(okJson({ choices: [{ message: { content: 'x' } }] }))
    const { generateDocument } = await import('../src/lib/utils/ai')

    await generateDocument('hi')

    // Trailing slash is trimmed before the path is appended.
    expect(mockFetch.mock.calls[0][0]).toBe('https://my.host/v1/chat/completions')
  })
})

describe('error handling', () => {
  it('maps 401 to an invalid-key message', async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 401, json: async () => ({}) })
    const { generateDocument, AIError } = await import('../src/lib/utils/ai')
    await expect(generateDocument('x')).rejects.toThrowError(AIError)
    await expect(generateDocument('x')).rejects.toThrow('Invalid API key')
  })

  it('maps 429 to a rate-limited message', async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 429, json: async () => ({}) })
    const { generateDocument } = await import('../src/lib/utils/ai')
    await expect(generateDocument('x')).rejects.toThrow('Rate limited by provider')
  })

  it('throws when no API key is configured', async () => {
    cfg.apiKey = ''
    const { generateDocument } = await import('../src/lib/utils/ai')
    await expect(generateDocument('x')).rejects.toThrow('No API key configured')
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('throws on an empty model response', async () => {
    mockFetch.mockResolvedValueOnce(okJson({ content: [] }))
    const { generateFromTemplate } = await import('../src/lib/utils/ai')
    await expect(generateFromTemplate('t', 'p')).rejects.toThrow('empty response')
  })

  it('wraps a network failure in a friendly AIError', async () => {
    mockFetch.mockRejectedValueOnce(new Error('boom'))
    const { generateDocument } = await import('../src/lib/utils/ai')
    await expect(generateDocument('x')).rejects.toThrow('Could not reach the AI provider')
  })
})

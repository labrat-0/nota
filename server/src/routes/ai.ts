import { Hono } from 'hono'
import Anthropic from '@anthropic-ai/sdk'
import type { AppVariables } from '../types'
import { jwtMiddleware } from '../middleware/jwt'
import { getCredits, consumeCredit } from '../db/schema'

const SYSTEM_PROMPT =
  'You are a markdown template-fill assistant for a markdown editor called Nota. ' +
  'The user provides a markdown template skeleton and a request describing how to fill it in. ' +
  'Fill in the template according to the request, preserving its markdown structure. ' +
  'Output ONLY the resulting markdown document — no preamble, no explanation, no code fences ' +
  'wrapping the whole response.'

export function aiRoutes(): Hono<{ Variables: AppVariables }> {
  const app = new Hono<{ Variables: AppVariables }>()

  app.post('/generate', jwtMiddleware, async (c) => {
    const { sub } = c.get('user')!
    const db = c.get('db')!
    const github_id = Number(sub)

    let body: { template?: unknown; prompt?: unknown }
    try {
      body = await c.req.json()
    } catch {
      return c.json({ error: 'invalid_body' }, 400)
    }

    const { template, prompt } = body
    if (typeof template !== 'string' || template.trim() === '' ||
        typeof prompt !== 'string' || prompt.trim() === '') {
      return c.json({ error: 'invalid_input' }, 400)
    }

    const { credits, resetAt } = getCredits(db, github_id)
    if (credits <= 0) {
      return c.json({ error: 'out_of_credits', resetAt }, 402)
    }

    try {
      const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })
      const message = await anthropic.messages.create({
        model: 'claude-haiku-4-5',
        max_tokens: 4096,
        system: [
          {
            type: 'text',
            text: SYSTEM_PROMPT,
            cache_control: { type: 'ephemeral' },
          },
        ],
        messages: [
          {
            role: 'user',
            content:
              `Markdown template skeleton:\n\n${template}\n\n` +
              `Request:\n\n${prompt}`,
          },
        ],
      })

      const content = message.content
        .filter((block): block is Anthropic.TextBlock => block.type === 'text')
        .map((block) => block.text)
        .join('')

      consumeCredit(db, github_id)
      return c.json({ content, creditsRemaining: credits - 1 })
    } catch (err) {
      console.error('AI generate error:', err)
      return c.json({ error: 'ai_failed' }, 502)
    }
  })

  app.get('/credits', jwtMiddleware, (c) => {
    const { sub } = c.get('user')!
    const db = c.get('db')!
    const { plan, credits, resetAt } = getCredits(db, Number(sub))
    return c.json({ plan, credits, resetAt })
  })

  return app
}

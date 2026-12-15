/**
 * Provider-agnostic AI gateway. Routes call generateText() / generateImage() and never a
 * vendor API directly, so a provider can be swapped or added (images next) in one place.
 *
 * Text: Claude through the Messages API with structured JSON output, validated again here.
 * Keys are platform-level env values (ANTHROPIC_API_KEY); they are never put in prompts
 * and never logged. Prompts carry customer text, so they are never logged either.
 */
import { logger } from '../lib/logger.js'

export const AI_MODELS = {
  ideas: 'claude-sonnet-5-5',
  bulk: 'claude-haiku-5-5',
}

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages'
const ANTHROPIC_VERSION = '2023-06-01'
// Server-side refusal fallback (Sonnet 5.5 only; Haiku has none). Routes a declined
// request to a fallback model inside the same call.
const FALLBACK_BETA = 'server-side-fallback-2026-07-01'
const FALLBACK_MODELS = new Set(['claude-sonnet-5-5'])

const DEFAULT_TIMEOUT_MS = 60_000
const RETRY_DELAY_MS = 800

export class AiError extends Error {
  constructor(code, message, status = 502) {
    super(message)
    this.code = code
    this.status = status
  }
}

export function aiConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim())
}

function retryable(status) {
  return status === 408 || status === 429 || status >= 500
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** One HTTP attempt. Throws AiError with `retry` set when another attempt may help. */
async function anthropicAttempt(body, { timeoutMs }) {
  const headers = {
    'content-type': 'application/json',
    'x-api-key': process.env.ANTHROPIC_API_KEY.trim(),
    'anthropic-version': ANTHROPIC_VERSION,
  }
  if (body.fallbacks) headers['anthropic-beta'] = FALLBACK_BETA

  let res
  try {
    res = await fetch(ANTHROPIC_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch (err) {
    const timedOut = err?.name === 'TimeoutError' || err?.name === 'AbortError'
    const e = timedOut
      ? new AiError('AI_TIMEOUT', 'The AI provider took too long to answer. No credits were used.', 504)
      : new AiError('AI_PROVIDER_ERROR', 'Could not reach the AI provider. No credits were used.', 502)
    e.retry = true
    throw e
  }

  let json = null
  try {
    json = await res.json()
  } catch {
    json = null
  }

  if (!res.ok) {
    const type = json?.error?.type || 'unknown'
    logger.warn('AI provider error', { provider: 'anthropic', status: res.status, type })
    if (res.status === 401 || res.status === 403) {
      throw new AiError('AI_PROVIDER_AUTH', 'The AI provider rejected the platform key.', 502)
    }
    const e = new AiError('AI_PROVIDER_ERROR', 'The AI provider returned an error. No credits were used.', 502)
    e.retry = retryable(res.status)
    throw e
  }
  return json
}

/** Read the JSON text block of a Messages API response and check the stop reason. */
export function parseStructured(json) {
  if (json?.stop_reason === 'refusal') {
    throw new AiError('AI_REFUSED', 'The AI declined this request. Try a different topic.', 422)
  }
  if (json?.stop_reason === 'max_tokens') {
    throw new AiError('AI_INVALID_OUTPUT', 'The AI answer was cut off. Try fewer ideas.', 502)
  }
  const text = (json?.content || []).find((b) => b?.type === 'text')?.text
  if (typeof text !== 'string') {
    throw new AiError('AI_INVALID_OUTPUT', 'The AI returned no usable answer.', 502)
  }
  try {
    return JSON.parse(text)
  } catch {
    throw new AiError('AI_INVALID_OUTPUT', 'The AI returned malformed output.', 502)
  }
}

async function anthropicText({ model, system, prompt, schema, maxTokens, effort, timeoutMs }) {
  const body = {
    model,
    max_tokens: maxTokens,
    system,
    messages: [{ role: 'user', content: prompt }],
    output_config: {
      effort,
      format: { type: 'json_schema', schema },
    },
  }
  if (FALLBACK_MODELS.has(model)) body.fallbacks = 'default'

  let lastErr
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const started = Date.now()
      const json = await anthropicAttempt(body, { timeoutMs })
      const data = parseStructured(json)
      logger.info('AI text generated', {
        provider: 'anthropic',
        model: json.model || model,
        inTokens: json.usage?.input_tokens,
        outTokens: json.usage?.output_tokens,
        ms: Date.now() - started,
      })
      return { data, model: json.model || model, usage: json.usage || null }
    } catch (err) {
      lastErr = err
      if (!err?.retry || attempt === 1) break
      await sleep(RETRY_DELAY_MS)
    }
  }
  throw lastErr
}

const TEXT_PROVIDERS = { anthropic: anthropicText }

function textProviderFor(model) {
  if (String(model).startsWith('claude-')) return TEXT_PROVIDERS.anthropic
  throw new AiError('AI_NOT_CONFIGURED', `No text provider for model ${model}.`, 503)
}

/**
 * Generate structured JSON text. `validate(data)` runs on the parsed output and must
 * return the cleaned value or throw. Throws AiError on any failure.
 */
export async function generateText({
  task = 'ideas',
  model = AI_MODELS[task] || AI_MODELS.ideas,
  system,
  prompt,
  schema,
  validate,
  maxTokens = 16_000,
  effort = 'medium',
  timeoutMs = DEFAULT_TIMEOUT_MS,
}) {
  if (!aiConfigured()) {
    throw new AiError('AI_NOT_CONFIGURED', 'AI is not configured on this server yet.', 503)
  }
  const provider = textProviderFor(model)
  const out = await provider({ model, system, prompt, schema, maxTokens, effort, timeoutMs })
  return { ...out, data: validate ? validate(out.data) : out.data }
}

/**
 * Image generation interface. A provider (for example the OpenAI image API, with
 * OPENAI_API_KEY) plugs in here and returns { url | b64, mime, model }.
 */
export async function generateImage() {
  throw new AiError('NOT_IMPLEMENTED', 'AI images are not available yet.', 501)
}

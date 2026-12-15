import crypto from 'node:crypto'

/**
 * Thin HTTP client for the Zernio v1 API (https://docs.zernio.com, read December 2026).
 * Base URL https://zernio.com/api/v1, auth `Authorization: Bearer <ZERNIO_API_KEY>`.
 * Only ZERNIO_API_KEY and ZERNIO_WEBHOOK_SECRET come from env (platform level).
 */
export const ZERNIO_API_BASE = 'https://zernio.com/api/v1'

export class ZernioError extends Error {
  constructor(message, { status = 0, code = '', details = null } = {}) {
    super(message)
    this.name = 'ZernioError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export function zernioApiKey() {
  return process.env.ZERNIO_API_KEY?.trim() || ''
}

export function isZernioConfigured() {
  return Boolean(zernioApiKey())
}

/** Error bodies are not fully documented: read code and message from the usual places. */
function errorFrom(status, body) {
  const err = body && typeof body === 'object' ? body : {}
  const nested = err.error && typeof err.error === 'object' ? err.error : {}
  const code = String(err.code || nested.code || err.reason || '')
  const message =
    (typeof err.error === 'string' && err.error) ||
    err.message ||
    nested.message ||
    `Zernio API error (${status})`
  return new ZernioError(message, {
    status,
    code,
    details: err.details || nested.details || null,
  })
}

async function request(method, path, { query, body, headers = {} } = {}) {
  const key = zernioApiKey()
  if (!key) throw new ZernioError('ZERNIO_API_KEY is not set', { code: 'NOT_CONFIGURED' })
  const qs = query
    ? `?${new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== ''))}`
    : ''
  const res = await fetch(`${ZERNIO_API_BASE}${path}${qs}`, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw errorFrom(res.status, data)
  return { status: res.status, data }
}

/** POST /v1/profiles. A duplicate externalId is 409 profile_external_id_conflict. */
export async function createProfile({ name, externalId }) {
  const { data } = await request('POST', '/profiles', { body: { name, externalId } })
  return data.profile || null
}

/** GET /v1/profiles?externalId= returns { profiles: [...] }. */
export async function findProfilesByExternalId(externalId) {
  const { data } = await request('GET', '/profiles', { query: { externalId } })
  return Array.isArray(data.profiles) ? data.profiles : []
}

/** GET /v1/connect/{platform}?profileId=&redirect_url= returns { authUrl, state }. */
export async function getConnectUrl(platform, { profileId, redirectUrl }) {
  const { data } = await request('GET', `/connect/${encodeURIComponent(platform)}`, {
    query: { profileId, redirect_url: redirectUrl },
  })
  if (!data.authUrl) throw new ZernioError('Zernio did not return an authUrl', { code: 'NO_AUTH_URL' })
  return data
}

/** GET /v1/accounts?profileId= returns { accounts: [...] }. */
export async function listAccounts(profileId) {
  const { data } = await request('GET', '/accounts', { query: { profileId } })
  return Array.isArray(data.accounts) ? data.accounts : []
}

/** DELETE /v1/accounts/{accountId}. 404 means it is already gone. */
export async function deleteAccount(accountId) {
  try {
    const { data } = await request('DELETE', `/accounts/${encodeURIComponent(accountId)}`)
    return { ok: true, ...data }
  } catch (err) {
    if (err instanceof ZernioError && err.status === 404) return { ok: true, alreadyGone: true }
    throw err
  }
}

/**
 * POST /v1/posts. 201 created, 202 X waiting on balance, 207 partial or failed,
 * 200 idempotent retry. Returns { status, data }; callers inspect 207.
 */
export async function createPost(payload, { idempotencyKey } = {}) {
  return request('POST', '/posts', {
    body: payload,
    headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
  })
}

/**
 * v1 webhook signature: `X-Zernio-Signature` is the lowercase hex HMAC-SHA256 of the
 * raw body. The key is the UTF-8 secret, or the decoded bytes of a `whsec_` secret.
 * v1 carries no timestamp, so replay protection is the event id (see WebhookEvent).
 */
export function webhookKey(secret) {
  const value = String(secret || '').trim()
  if (value.startsWith('whsec_')) {
    const decoded = Buffer.from(value.slice(6), 'base64')
    if (decoded.length) return decoded
  }
  return Buffer.from(value, 'utf8')
}

export function signWebhookBody(rawBody, secret) {
  return crypto.createHmac('sha256', webhookKey(secret)).update(rawBody).digest('hex')
}

export function verifyWebhookSignature(rawBody, signature, secret) {
  if (!secret || typeof signature !== 'string' || !/^[0-9a-f]{64}$/i.test(signature.trim())) {
    return false
  }
  const expected = Buffer.from(signWebhookBody(rawBody, secret), 'hex')
  const given = Buffer.from(signature.trim().toLowerCase(), 'hex')
  return given.length === expected.length && crypto.timingSafeEqual(given, expected)
}

import crypto from 'node:crypto'
import { getEncryptionKey } from './tokenVault.js'

/**
 * Stateless, signed OAuth `state` (works on serverless: no in-memory store).
 * Format: base64url(JSON{w,p,n,e}).base64url(HMAC-SHA256)
 *   w = workspaceId, p = provider, n = random nonce, e = expiry (ms epoch)
 */
export const OAUTH_STATE_TTL_MS = 10 * 60 * 1000
const MAX_STATE_LENGTH = 2048

/** OAUTH_STATE_SECRET, else a key derived from ENCRYPTION_KEY (HKDF), else a dev-only constant. */
export function oauthStateSecret() {
  const explicit = process.env.OAUTH_STATE_SECRET?.trim()
  if (explicit) return explicit
  const key = getEncryptionKey()
  if (key) return Buffer.from(crypto.hkdfSync('sha256', key, Buffer.alloc(0), 'oauth-state-v1', 32))
  if (process.env.NODE_ENV === 'production') {
    throw new Error('OAUTH_STATE_SECRET or ENCRYPTION_KEY must be set in production')
  }
  return 'pulse-oauth-state-dev-only'
}

function sign(body, secret) {
  return crypto.createHmac('sha256', secret).update(body).digest()
}

export function createOAuthState(workspaceId, { provider = '', ttlMs = OAUTH_STATE_TTL_MS, now = Date.now() } = {}) {
  if (!workspaceId) throw new Error('workspaceId is required for OAuth state')
  const payload = {
    w: String(workspaceId),
    p: provider,
    n: crypto.randomBytes(16).toString('base64url'),
    e: now + ttlMs,
  }
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return `${body}.${sign(body, oauthStateSecret()).toString('base64url')}`
}

/** Returns { workspaceId, nonce, expiresAt } or null when invalid, tampered, for another provider or expired. */
export function verifyOAuthState(state, { provider = '', now = Date.now() } = {}) {
  if (typeof state !== 'string' || !state || state.length > MAX_STATE_LENGTH) return null
  const dot = state.indexOf('.')
  if (dot <= 0 || dot !== state.lastIndexOf('.')) return null
  const body = state.slice(0, dot)
  const sig = Buffer.from(state.slice(dot + 1), 'base64url')
  const expected = sign(body, oauthStateSecret())
  if (sig.length !== expected.length || !crypto.timingSafeEqual(sig, expected)) return null

  let payload
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'))
  } catch {
    return null
  }
  if (!payload || typeof payload.w !== 'string' || !payload.w) return null
  if (typeof payload.e !== 'number' || typeof payload.n !== 'string') return null
  if ((payload.p || '') !== provider) return null
  if (now > payload.e) return null
  return { workspaceId: payload.w, nonce: payload.n, expiresAt: payload.e }
}

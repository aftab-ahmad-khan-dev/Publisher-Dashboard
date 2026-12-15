import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { createOAuthState, verifyOAuthState, OAUTH_STATE_TTL_MS } from '../src/lib/oauthState.js'

const VARS = ['OAUTH_STATE_SECRET', 'ENCRYPTION_KEY', 'NODE_ENV']
let saved

beforeEach(() => {
  saved = Object.fromEntries(VARS.map((v) => [v, process.env[v]]))
  process.env.OAUTH_STATE_SECRET = 'test-state-secret'
  delete process.env.ENCRYPTION_KEY
  process.env.NODE_ENV = 'test'
})

afterEach(() => {
  for (const [name, value] of Object.entries(saved)) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
})

test('round-trips workspaceId with a nonce and 10 minute expiry', () => {
  const now = 1_700_000_000_000
  const state = createOAuthState('user_abc', { provider: 'linkedin', now })
  const out = verifyOAuthState(state, { provider: 'linkedin', now })
  assert.equal(out.workspaceId, 'user_abc')
  assert.equal(out.expiresAt, now + OAUTH_STATE_TTL_MS)
  assert.equal(OAUTH_STATE_TTL_MS, 10 * 60 * 1000)
  assert.ok(out.nonce.length >= 16)
})

test('each state is unique', () => {
  assert.notEqual(createOAuthState('w', { provider: 'linkedin' }), createOAuthState('w', { provider: 'linkedin' }))
})

test('rejects expired state', () => {
  const now = Date.now()
  const state = createOAuthState('w', { provider: 'linkedin', now })
  assert.ok(verifyOAuthState(state, { provider: 'linkedin', now: now + OAUTH_STATE_TTL_MS }))
  assert.equal(verifyOAuthState(state, { provider: 'linkedin', now: now + OAUTH_STATE_TTL_MS + 1 }), null)
})

test('rejects tampered payload or signature', () => {
  const state = createOAuthState('victim', { provider: 'linkedin' })
  const [body, sig] = state.split('.')
  const payload = JSON.parse(Buffer.from(body, 'base64url').toString())
  payload.w = 'attacker'
  const forged = `${Buffer.from(JSON.stringify(payload)).toString('base64url')}.${sig}`
  assert.equal(verifyOAuthState(forged, { provider: 'linkedin' }), null)

  const flipped = sig.slice(0, -2) + (sig.at(-2) === 'A' ? 'B' : 'A') + sig.at(-1)
  assert.equal(verifyOAuthState(`${body}.${flipped}`, { provider: 'linkedin' }), null)
  assert.equal(verifyOAuthState(`${body}.`, { provider: 'linkedin' }), null)
})

test('rejects state signed with another secret', () => {
  const state = createOAuthState('w', { provider: 'linkedin' })
  process.env.OAUTH_STATE_SECRET = 'rotated'
  assert.equal(verifyOAuthState(state, { provider: 'linkedin' }), null)
})

test('rejects state issued for another provider', () => {
  const state = createOAuthState('w', { provider: 'gmail' })
  assert.equal(verifyOAuthState(state, { provider: 'linkedin' }), null)
})

test('rejects malformed input', () => {
  for (const bad of [undefined, null, '', 'nodot', '.sig', 'a.b.c', 'x'.repeat(5000), 42]) {
    assert.equal(verifyOAuthState(bad, { provider: 'linkedin' }), null)
  }
})

test('derives the secret from ENCRYPTION_KEY when OAUTH_STATE_SECRET is unset', () => {
  delete process.env.OAUTH_STATE_SECRET
  process.env.ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex')
  const state = createOAuthState('w', { provider: 'linkedin' })
  assert.equal(verifyOAuthState(state, { provider: 'linkedin' }).workspaceId, 'w')
  process.env.ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex')
  assert.equal(verifyOAuthState(state, { provider: 'linkedin' }), null)
})

test('production refuses to sign without a secret', () => {
  delete process.env.OAUTH_STATE_SECRET
  process.env.NODE_ENV = 'production'
  assert.throws(() => createOAuthState('w', { provider: 'linkedin' }), /must be set in production/)
})

test('requires a workspaceId', () => {
  assert.throws(() => createOAuthState('', { provider: 'linkedin' }), /workspaceId/)
})

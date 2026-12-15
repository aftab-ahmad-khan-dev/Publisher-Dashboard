// Zernio adapter: connect start, webhook signature and replay, limits, publish mapping.
// The connector store is in memory and fetch is mocked: no database, no network.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { setConnectorStore } from '../src/connectors/store.js'
import { getAdapter, listAdapters } from '../src/connectors/index.js'
import { buildZernioPostPayload, handleZernioWebhook } from '../src/connectors/zernio.js'
import { signWebhookBody, verifyWebhookSignature, ZERNIO_API_BASE } from '../src/connectors/zernioClient.js'
import { ConnectorError } from '../src/connectors/errors.js'
import { publishToAllPlatforms } from '../src/lib/publishers/index.js'
import { createMemoryStore, mockZernioFetch } from './_memoryConnectorStore.js'

const SECRET = 'zernio-webhook-secret'
const originalFetch = globalThis.fetch
let savedEnv
let store

beforeEach(() => {
  savedEnv = { ...process.env }
  process.env.ZERNIO_API_KEY = 'sk_test_key'
  process.env.ZERNIO_WEBHOOK_SECRET = SECRET
  process.env.WEB_URL = 'https://app.example.com'
  process.env.ENCRYPTION_KEY = crypto.randomBytes(32).toString('base64')
  process.env.NODE_ENV = 'test'
  store = createMemoryStore()
  setConnectorStore(store)
})

afterEach(() => {
  process.env = savedEnv
  globalThis.fetch = originalFetch
  setConnectorStore()
})

function delivery(event, { secret = SECRET, signature } = {}) {
  const rawBody = Buffer.from(JSON.stringify(event))
  return { rawBody, headers: { 'x-zernio-signature': signature ?? signWebhookBody(rawBody, secret) } }
}

const connected = (overrides = {}) => ({
  id: 'evt_1',
  event: 'account.connected',
  timestamp: '2026-12-14T10:00:00Z',
  profiles: [{ id: 'prof_a', externalId: 'user_a' }],
  account: { accountId: 'acc_1', profileId: 'prof_a', platform: 'tiktok', username: 'shop_a', displayName: 'Shop A' },
  ...overrides,
})

test('registry lists TikTok, X and the native channels; optional Zernio channels stay hidden', () => {
  const ids = listAdapters().map((a) => a.id)
  assert.deepEqual(ids, ['tiktok', 'youtube', 'x', 'linkedin', 'reddit', 'gmail'])
  assert.equal(getAdapter('instagram'), null)
  assert.equal(getAdapter('__proto__'), null)
})

test('connect start creates one profile per workspace and returns the hosted authUrl', async () => {
  const { fetchImpl, calls } = mockZernioFetch({
    'POST /api/v1/profiles': () => ({ status: 201, body: { profile: { _id: 'prof_a' } } }),
    'GET /api/v1/connect/tiktok': () => ({ body: { authUrl: 'https://zernio.com/connect/abc', state: 's' } }),
    'GET /api/v1/connect/twitter': () => ({ body: { authUrl: 'https://zernio.com/connect/x', state: 's' } }),
  })
  globalThis.fetch = fetchImpl

  const out = await getAdapter('tiktok').connect({ workspaceId: 'user_a', plan: 'starter' })
  assert.deepEqual(out, { authUrl: 'https://zernio.com/connect/abc' })
  assert.equal(calls[0].body.externalId, 'user_a')
  assert.equal(calls[0].headers.Authorization, 'Bearer sk_test_key')
  assert.deepEqual(calls[1].query, { profileId: 'prof_a', redirect_url: 'https://app.example.com/connect' })
  assert.ok(ZERNIO_API_BASE.startsWith('https://zernio.com/api/v1'))

  await getAdapter('x').connect({ workspaceId: 'user_a', plan: 'starter' })
  assert.equal(calls.filter((c) => c.path === '/api/v1/profiles').length, 1, 'profile is reused')
  assert.equal(calls.at(-1).path, '/api/v1/connect/twitter')
})

test('connect start reuses the existing profile on 409 profile_external_id_conflict', async () => {
  const { fetchImpl } = mockZernioFetch({
    'POST /api/v1/profiles': () => ({
      status: 409,
      body: { code: 'profile_external_id_conflict', details: { existingProfileId: 'prof_old' } },
    }),
    'GET /api/v1/connect/tiktok': () => ({ body: { authUrl: 'https://zernio.com/c' } }),
  })
  globalThis.fetch = fetchImpl
  await getAdapter('tiktok').connect({ workspaceId: 'user_a', plan: 'pro' })
  assert.equal((await store.getProfile('user_a', 'zernio')).externalProfileId, 'prof_old')
})

test('connect start enforces the per-plan account limit before calling Zernio', async () => {
  const { fetchImpl, calls } = mockZernioFetch({})
  globalThis.fetch = fetchImpl
  for (const n of [1, 2, 3]) {
    await store.upsertConnection('user_a', 'tiktok', `acc_${n}`, { via: 'zernio', status: 'connected' })
  }
  await assert.rejects(getAdapter('x').connect({ workspaceId: 'user_a', plan: 'starter' }), (err) => {
    assert.ok(err instanceof ConnectorError)
    assert.equal(err.code, 'CHANNEL_LIMIT')
    assert.equal(err.status, 403)
    assert.equal(err.extra.limit, 3)
    assert.equal(err.extra.used, 3)
    return true
  })
  await assert.rejects(getAdapter('x').connect({ workspaceId: 'user_b', plan: 'none' }), { code: 'CHANNEL_LIMIT' })
  assert.equal(calls.length, 0)
})

test('connect start without ZERNIO_API_KEY is a plain NOT_AVAILABLE error', async () => {
  delete process.env.ZERNIO_API_KEY
  assert.equal(getAdapter('tiktok').capabilities().available, false)
  await assert.rejects(getAdapter('tiktok').connect({ workspaceId: 'user_a', plan: 'pro' }), {
    code: 'NOT_AVAILABLE',
  })
})

test('webhook: valid signature stores the account under the workspace that owns the profile', async () => {
  await store.saveProfile('user_a', 'zernio', 'prof_a')
  const out = await handleZernioWebhook(delivery(connected()))
  assert.equal(out.status, 200)
  assert.equal(out.body.applied, 'connected')
  const rows = await store.listConnections('user_a')
  assert.equal(rows.length, 1)
  assert.equal(rows[0].provider, 'tiktok')
  assert.equal(rows[0].externalAccountId, 'acc_1')
  assert.equal(rows[0].displayName, 'Shop A')
  assert.equal(rows[0].secretData, undefined, 'no token stored for Zernio')
})

test('webhook: invalid, missing or wrong-secret signatures are rejected and change nothing', async () => {
  await store.saveProfile('user_a', 'zernio', 'prof_a')
  const good = delivery(connected())
  const tampered = { rawBody: Buffer.from(good.rawBody.toString().replace('acc_1', 'acc_9')), headers: good.headers }
  for (const d of [
    tampered,
    delivery(connected(), { signature: '' }),
    delivery(connected(), { signature: 'not-hex' }),
    delivery(connected(), { secret: 'other-secret' }),
  ]) {
    const out = await handleZernioWebhook(d)
    assert.equal(out.status, 401)
  }
  assert.equal((await store.listConnections('user_a')).length, 0)
  assert.equal(store.state.events.size, 0)
})

test('webhook: no ZERNIO_WEBHOOK_SECRET means 503, never unsigned processing', async () => {
  delete process.env.ZERNIO_WEBHOOK_SECRET
  const out = await handleZernioWebhook(delivery(connected()))
  assert.equal(out.status, 503)
})

test('webhook: a replayed event id is acknowledged once and not applied twice', async () => {
  await store.saveProfile('user_a', 'zernio', 'prof_a')
  assert.equal((await handleZernioWebhook(delivery(connected()))).body.applied, 'connected')
  await store.updateConnection('user_a', 'acc_1', { displayName: 'changed locally' })
  const replay = await handleZernioWebhook(delivery(connected()))
  assert.equal(replay.status, 200)
  assert.equal(replay.body.duplicate, true)
  assert.equal((await store.listConnections('user_a'))[0].displayName, 'changed locally')
})

test('webhook: account.disconnected marks the account, by workspace and disconnection type', async () => {
  await store.saveProfile('user_a', 'zernio', 'prof_a')
  await handleZernioWebhook(delivery(connected()))
  const lost = connected({ id: 'evt_2', event: 'account.disconnected' })
  lost.account = { ...lost.account, disconnectionType: 'unintentional', reason: 'token expired' }
  assert.equal((await handleZernioWebhook(delivery(lost))).body.applied, 'disconnected')
  const row = (await store.listConnections('user_a'))[0]
  assert.equal(row.status, 'needs_reconnect')
  assert.equal(row.metadata.reason, 'token expired')
})

test('webhook: unknown profiles and mismatched externalIds are ignored', async () => {
  const unknown = await handleZernioWebhook(delivery(connected()))
  assert.equal(unknown.body.ignored, 'unknown_profile')
  await store.saveProfile('user_a', 'zernio', 'prof_a')
  const spoof = connected({ id: 'evt_3', profiles: [{ id: 'prof_a', externalId: 'user_b' }] })
  assert.equal((await handleZernioWebhook(delivery(spoof))).body.ignored, 'profile_mismatch')
  assert.equal((await store.listConnections('user_a')).length, 0)
  assert.equal((await store.listConnections('user_b')).length, 0)
})

test('webhook signature accepts a whsec_ secret as its decoded bytes', () => {
  const secret = `whsec_${Buffer.from('raw-key-bytes').toString('base64')}`
  const body = Buffer.from('{"id":"e"}')
  const expected = crypto.createHmac('sha256', Buffer.from('raw-key-bytes')).update(body).digest('hex')
  assert.equal(signWebhookBody(body, secret), expected)
  assert.equal(verifyWebhookSignature(body, expected, secret), true)
  assert.equal(verifyWebhookSignature(body, expected.toUpperCase(), secret), true)
})

test('publish payload maps channel, accounts, text and media', () => {
  const p = buildZernioPostPayload({ channel: 'x', accountIds: ['a1', 'a2'], text: 'Hello', imageUrl: 'https://cdn/x.jpg' })
  assert.deepEqual(p, {
    content: 'Hello',
    platforms: [
      { platform: 'twitter', accountId: 'a1' },
      { platform: 'twitter', accountId: 'a2' },
    ],
    publishNow: true,
    mediaItems: [{ type: 'image', url: 'https://cdn/x.jpg' }],
  })
  const t = buildZernioPostPayload({ channel: 'tiktok', accountIds: ['t1'], text: 'Hi', options: { tiktokSettings: { privacyLevel: 'SELF_ONLY' } } })
  assert.equal(t.platforms[0].platform, 'tiktok')
  assert.equal(t.mediaItems, undefined)
  assert.deepEqual(t.tiktokSettings, { privacyLevel: 'SELF_ONLY' })
})

test('scheduler path: publishToAllPlatforms sends X through Zernio with an idempotency key', async () => {
  await store.upsertConnection('user_a', 'x', 'acc_x', { via: 'zernio', status: 'connected' })
  await store.upsertConnection('user_b', 'x', 'acc_other', { via: 'zernio', status: 'connected' })
  const { fetchImpl, calls } = mockZernioFetch({
    'POST /api/v1/posts': () => ({
      status: 201,
      body: { post: { _id: 'post_1', status: 'published', platforms: [{ platform: 'twitter', platformPostUrl: 'https://x.com/i/1' }] } },
    }),
  })
  globalThis.fetch = fetchImpl
  const outcome = await publishToAllPlatforms({
    platforms: ['x'],
    postState: { body: 'Launch day', hashtags: [] },
    config: {},
    workspaceId: 'user_a',
  })
  assert.equal(outcome.ok, true)
  assert.deepEqual(outcome.results[0], { platform: 'x', ok: true, postId: 'post_1', url: 'https://x.com/i/1', mode: 'zernio' })
  assert.deepEqual(calls[0].body.platforms, [{ platform: 'twitter', accountId: 'acc_x' }], 'only this workspace')
  assert.match(calls[0].headers['Idempotency-Key'], /^[0-9a-f]{64}$/)
})

test('publish: a 207 with a failed target reports the error; no connection reports plainly', async () => {
  await store.upsertConnection('user_a', 'tiktok', 'acc_t', { via: 'zernio', status: 'connected' })
  const { fetchImpl } = mockZernioFetch({
    'POST /api/v1/posts': () => ({
      status: 207,
      body: { post: { _id: 'p' }, platformResults: [{ platform: 'tiktok', status: 'failed', error: 'Video required' }] },
    }),
  })
  globalThis.fetch = fetchImpl
  await assert.rejects(getAdapter('tiktok').publish({ workspaceId: 'user_a' }, { text: 'x' }), /Video required/)
  await assert.rejects(getAdapter('x').publish({ workspaceId: 'user_a' }, { text: 'x' }), /not connected/)
})

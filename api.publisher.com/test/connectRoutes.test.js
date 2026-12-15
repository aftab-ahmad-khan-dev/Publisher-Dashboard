// /api/connect routes: plan gate, workspace isolation, limit enforcement.
// Subscription and ApiConfig are stubbed, the connector store is in memory, fetch is mocked.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { Subscription } from '../src/models/Subscription.js'
import { ApiConfig } from '../src/models/ApiConfig.js'
import { setConnectorStore } from '../src/connectors/store.js'
import { setCatalogStore } from '../src/stores/catalogStore.js'
import connectRouter from '../src/routes/connect.js'
import { createMemoryStore, mockZernioFetch } from './_memoryConnectorStore.js'
import { createMemoryCatalogStore } from './_memoryCatalogStore.js'

const originals = {
  subFindOne: Subscription.findOne,
  subCreate: Subscription.create,
  cfgFindOne: ApiConfig.findOne,
}
const originalFetch = globalThis.fetch
let savedEnv
let store
let subs
let zernio

beforeEach(async () => {
  savedEnv = { ...process.env }
  for (const name of Object.keys(process.env)) {
    if (/^(LINKEDIN_|REDDIT_|GMAIL_|SMTP_)/.test(name)) delete process.env[name]
  }
  process.env.ZERNIO_API_KEY = 'sk_test_key'
  process.env.WEB_URL = 'https://app.example.com'
  process.env.ENCRYPTION_KEY = crypto.randomBytes(32).toString('base64')
  process.env.NODE_ENV = 'test'

  subs = {}
  Subscription.findOne = async ({ workspaceId }) => subs[workspaceId] || null
  Subscription.create = async (doc) => (subs[doc.workspaceId] = { ...doc, save: async () => {} })
  ApiConfig.findOne = () => ({ lean: async () => null, then: (ok, fail) => Promise.resolve(null).then(ok, fail) })

  store = createMemoryStore()
  setConnectorStore(store)
  setCatalogStore(createMemoryCatalogStore())
  await store.saveProfile('user_a', 'zernio', 'prof_a')
  await store.saveProfile('user_b', 'zernio', 'prof_b')
  await store.upsertConnection('user_a', 'tiktok', 'acc_a', { via: 'zernio', status: 'connected', displayName: 'A shop' })
  await store.upsertConnection('user_b', 'tiktok', 'acc_b', { via: 'zernio', status: 'connected', displayName: 'B shop' })

  zernio = mockZernioFetch({
    'DELETE /api/v1/accounts/acc_a': () => ({ body: { message: 'Disconnected' } }),
    'DELETE /api/v1/accounts/acc_b': () => ({ body: { message: 'Disconnected' } }),
    'GET /api/v1/connect/tiktok': () => ({ body: { authUrl: 'https://zernio.com/c/tiktok' } }),
    'GET /api/v1/connect/twitter': () => ({ body: { authUrl: 'https://zernio.com/c/x' } }),
  })
  globalThis.fetch = zernio.fetchImpl
})

afterEach(() => {
  Subscription.findOne = originals.subFindOne
  Subscription.create = originals.subCreate
  ApiConfig.findOne = originals.cfgFindOne
  globalThis.fetch = originalFetch
  process.env = savedEnv
  setConnectorStore()
  setCatalogStore()
})

function activate(workspaceId, plan) {
  subs[workspaceId] = { workspaceId, plan, status: 'active', userEmail: `${workspaceId}@example.com` }
}

function call(method, url, { workspaceId, query = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = { method, url, headers: { 'x-user-email': `${workspaceId}@example.com` }, query, body: {}, workspaceId }
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code
        return this
      },
      json(body) {
        resolve({ status: this.statusCode, body })
      },
    }
    connectRouter(req, res, (err) => (err ? reject(err) : reject(new Error(`no route ${method} ${url}`))))
  })
}

test('GET /connect/channels lists only this workspace\'s accounts', async () => {
  activate('user_a', 'starter')
  const out = await call('GET', '/connect/channels', { workspaceId: 'user_a' })
  assert.equal(out.status, 200)
  assert.equal(out.body.limit, 3)
  assert.equal(out.body.used, 1)
  const tiktok = out.body.channels.find((c) => c.id === 'tiktok')
  assert.equal(tiktok.status, 'connected')
  assert.deepEqual(tiktok.accounts.map((a) => a.displayName), ['A shop'])
  assert.equal(out.body.channels.find((c) => c.id === 'x').status, 'not_connected')
  assert.equal(out.body.channels.find((c) => c.id === 'linkedin').status, 'not_connected')
  assert.equal(JSON.stringify(out.body).includes('acc_b'), false)
})

test('workspace B cannot disconnect workspace A\'s account', async () => {
  const byId = await call('DELETE', '/connect/tiktok', { workspaceId: 'user_b', query: { accountId: 'acc_a' } })
  assert.equal(byId.status, 404)
  assert.equal(zernio.calls.length, 0)
  assert.equal((await store.listConnections('user_a'))[0].status, 'connected')

  const all = await call('DELETE', '/connect/tiktok', { workspaceId: 'user_b' })
  assert.equal(all.status, 200)
  assert.equal(all.body.disconnected, 1)
  assert.deepEqual(zernio.calls.map((c) => `${c.method} ${c.path}`), ['DELETE /api/v1/accounts/acc_b'])
  assert.equal((await store.listConnections('user_a'))[0].status, 'connected')
  assert.equal((await store.listConnections('user_b'))[0].status, 'disconnected')
})

test('disconnect works without an active plan', async () => {
  const out = await call('DELETE', '/connect/tiktok', { workspaceId: 'user_a' })
  assert.equal(out.status, 200)
  assert.equal((await store.listConnections('user_a'))[0].status, 'disconnected')
})

test('POST /connect/:provider/start needs an active plan', async () => {
  const out = await call('POST', '/connect/tiktok/start', { workspaceId: 'user_a' })
  assert.equal(out.status, 403)
  assert.equal(out.body.code, 'PLAN_REQUIRED')
  assert.equal(zernio.calls.length, 0)
})

test('POST /connect/:provider/start returns the authUrl, using this workspace\'s profile', async () => {
  activate('user_a', 'growth')
  const out = await call('POST', '/connect/x/start', { workspaceId: 'user_a' })
  assert.equal(out.status, 200)
  assert.equal(out.body.authUrl, 'https://zernio.com/c/x')
  assert.equal(zernio.calls[0].query.profileId, 'prof_a')
})

test('POST /connect/:provider/start enforces the plan account limit', async () => {
  activate('user_a', 'starter')
  await store.upsertConnection('user_a', 'x', 'acc_a2', { via: 'zernio', status: 'connected' })
  await store.upsertConnection('user_a', 'x', 'acc_a3', { via: 'zernio', status: 'needs_reconnect' })
  const out = await call('POST', '/connect/tiktok/start', { workspaceId: 'user_a' })
  assert.equal(out.status, 403)
  assert.equal(out.body.code, 'CHANNEL_LIMIT')
  assert.equal(out.body.limit, 3)
  assert.equal(zernio.calls.length, 0)

  // Another workspace's accounts never count against this one.
  activate('user_b', 'starter')
  assert.equal((await call('POST', '/connect/tiktok/start', { workspaceId: 'user_b' })).status, 200)
})

test('unknown or switched-off channels are 404', async () => {
  activate('user_a', 'pro')
  for (const id of ['instagram', 'myspace', 'constructor']) {
    const out = await call('POST', `/connect/${id}/start`, { workspaceId: 'user_a' })
    assert.equal(out.status, 404)
  }
})

test('native channel without app setup returns a plain SETUP_REQUIRED message', async () => {
  activate('user_a', 'pro')
  const out = await call('POST', '/connect/linkedin/start', { workspaceId: 'user_a' })
  assert.equal(out.status, 409)
  assert.equal(out.body.code, 'SETUP_REQUIRED')
  assert.doesNotMatch(out.body.error, /client id|secret|token/i)
})

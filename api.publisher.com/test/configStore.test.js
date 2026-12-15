// Exercises configStore read/write paths with ApiConfig stubbed in memory (no database).
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { ApiConfig } from '../src/models/ApiConfig.js'
import {
  getWorkspaceConfig,
  saveLinkedInTokens,
  saveMetaConfig,
  saveGmailConfig,
  toClientConfig,
} from '../src/lib/configStore.js'
import { isEncrypted } from '../src/lib/tokenVault.js'

let store
let saved
const original = { findOne: ApiConfig.findOne, findOneAndUpdate: ApiConfig.findOneAndUpdate }
const clone = (v) => (v == null ? v : structuredClone(v))

beforeEach(() => {
  saved = { key: process.env.ENCRYPTION_KEY, env: process.env.NODE_ENV }
  process.env.ENCRYPTION_KEY = crypto.randomBytes(32).toString('base64')
  process.env.NODE_ENV = 'test'
  store = null
  ApiConfig.findOne = () => ({
    lean: async () => clone(store),
    then: (ok, fail) =>
      Promise.resolve(store ? { toObject: () => clone(store) } : null).then(ok, fail),
  })
  ApiConfig.findOneAndUpdate = async (_filter, update) => {
    store = { ...(store || {}), ...clone(update) }
    return store
  }
})

afterEach(() => {
  Object.assign(ApiConfig, original)
  for (const [name, value] of [['ENCRYPTION_KEY', saved.key], ['NODE_ENV', saved.env]]) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
})

test('secrets are encrypted in the DB and plaintext to callers', async () => {
  await saveMetaConfig('w1', { appId: 'app', appSecret: 'meta-secret', pageToken: 'page-tok' })
  assert.ok(isEncrypted(store.meta.appSecret))
  assert.ok(isEncrypted(store.meta.pageToken))
  assert.equal(store.meta.appId, 'app')

  const config = await getWorkspaceConfig('w1')
  assert.equal(config.meta.appSecret, 'meta-secret')
  assert.equal(config.meta.pageToken, 'page-tok')
  assert.equal(config.meta.connected, true)
})

test('token refresh write-back (saveLinkedInTokens) is encrypted and keeps other secrets', async () => {
  await saveMetaConfig('w1', { appId: 'app', appSecret: 'meta-secret' })
  await saveLinkedInTokens('w1', { clientId: 'cid', accessToken: 'li-at', refreshToken: 'li-rt' })
  await saveLinkedInTokens('w1', { accessToken: 'li-at-2' })

  assert.ok(isEncrypted(store.linkedin.accessToken))
  assert.ok(isEncrypted(store.linkedin.refreshToken))
  assert.ok(isEncrypted(store.meta.appSecret))
  const config = await getWorkspaceConfig('w1')
  assert.equal(config.linkedin.accessToken, 'li-at-2')
  assert.equal(config.linkedin.refreshToken, 'li-rt')
  assert.equal(config.meta.appSecret, 'meta-secret')
})

test('legacy plaintext is readable and encrypted on next write', async () => {
  store = { workspaceId: 'w1', threads: { accessToken: 'legacy', userId: 'u' } }
  assert.equal((await getWorkspaceConfig('w1')).threads.accessToken, 'legacy')
  await saveMetaConfig('w1', { appId: 'x' })
  assert.ok(isEncrypted(store.threads.accessToken))
  assert.equal((await getWorkspaceConfig('w1')).threads.accessToken, 'legacy')
})

test('gmail save path encrypts every section it writes', async () => {
  store = { workspaceId: 'w1', reddit: { clientId: 'r', clientSecret: 'plain-r' } }
  await saveGmailConfig('w1', { clientId: 'g', clientSecret: 'g-sec', refreshToken: 'g-rt' })
  assert.ok(isEncrypted(store.gmail.clientSecret))
  assert.ok(isEncrypted(store.gmail.refreshToken))
  assert.ok(isEncrypted(store.reddit.clientSecret))
  const config = await getWorkspaceConfig('w1')
  assert.equal(config.gmail.refreshToken, 'g-rt')
})

test('client view never carries secrets or ciphertext', async () => {
  await saveMetaConfig('w1', { appId: 'app', appSecret: 'meta-secret', pageToken: 'page-tok' })
  await saveLinkedInTokens('w1', { clientId: 'cid', accessToken: 'li-at' })
  const json = JSON.stringify(toClientConfig(await getWorkspaceConfig('w1')))
  assert.ok(!json.includes('meta-secret') && !json.includes('li-at') && !json.includes('enc:v1:'))
  assert.match(json, /"hasAppSecret":true/)
})

test('wrong key: reads blank the secret, saves keep the stored ciphertext', async () => {
  await saveMetaConfig('w1', { appId: 'app', appSecret: 'meta-secret' })
  const cipher = store.meta.appSecret
  process.env.ENCRYPTION_KEY = crypto.randomBytes(32).toString('base64')
  assert.equal((await getWorkspaceConfig('w1')).meta.appSecret, '')
  await saveMetaConfig('w1', { appId: 'app2' })
  assert.equal(store.meta.appSecret, cipher)
})

test('production without a key refuses new secrets', async () => {
  delete process.env.ENCRYPTION_KEY
  process.env.NODE_ENV = 'production'
  await assert.rejects(saveMetaConfig('w1', { appSecret: 'new' }), /refusing to store secrets/)
})

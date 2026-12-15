// GET /connect/channels catalog: every integration listed, help present, statuses from
// ApiConfig flags, no secret values in the payload, and no cross-workspace leakage.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { Subscription } from '../src/models/Subscription.js'
import { ApiConfig } from '../src/models/ApiConfig.js'
import { setConnectorStore } from '../src/connectors/store.js'
import { setCatalogStore } from '../src/stores/catalogStore.js'
import connectRouter from '../src/routes/connect.js'
import { createMemoryStore } from './_memoryConnectorStore.js'
import { createMemoryCatalogStore } from './_memoryCatalogStore.js'

const ALL_IDS = [
  'tiktok', 'youtube', 'x', 'linkedin', 'reddit', 'gmail', 'facebook', 'instagram',
  'threads', 'pinterest', 'google', 'quora', 'linkedin-export',
  'shopify', 'woocommerce', 'whop', 'etsy', 'gumroad', 'ebay',
]
const SECRETS = {
  metaSecret: 'META_APP_SECRET_VALUE_123',
  metaToken: 'META_PAGE_TOKEN_VALUE_456',
  pinToken: 'PINTEREST_TOKEN_VALUE_789',
  threadsToken: 'THREADS_TOKEN_VALUE_abc',
  liToken: 'LINKEDIN_ACCESS_TOKEN_def',
  liSecret: 'LINKEDIN_CLIENT_SECRET_ghi',
  gmailRefresh: 'GMAIL_REFRESH_TOKEN_jkl',
  gmailSecret: 'GMAIL_CLIENT_SECRET_mno',
  redditSecret: 'REDDIT_CLIENT_SECRET_pqr',
  redditRefresh: 'REDDIT_REFRESH_TOKEN_stu',
}

const DOCS = {
  // Workspace A: everything set up.
  user_a: {
    workspaceId: 'user_a',
    meta: { appId: 'meta-app-a', appSecret: SECRETS.metaSecret, pageToken: SECRETS.metaToken },
    linkedin: { clientId: 'li-a', clientSecret: SECRETS.liSecret, accessToken: SECRETS.liToken },
    reddit: { clientId: 'rd-a', clientSecret: SECRETS.redditSecret, refreshToken: SECRETS.redditRefresh, subreddit: 'alpha' },
    quora: { profileUrl: 'https://www.quora.com/profile/Alpha' },
    pinterest: { accessToken: SECRETS.pinToken, boardId: '1234567890' },
    threads: { accessToken: SECRETS.threadsToken, userId: '42' },
    gmail: { clientId: 'gm-a', clientSecret: SECRETS.gmailSecret, refreshToken: SECRETS.gmailRefresh, fromEmail: 'a@example.com' },
  },
  // Workspace B: only partial Pinterest and a Meta app id.
  user_b: {
    workspaceId: 'user_b',
    meta: { appId: 'meta-app-b' },
    pinterest: { boardId: '999' },
  },
}

const originals = { subFindOne: Subscription.findOne, cfgFindOne: ApiConfig.findOne }
let savedEnv

beforeEach(() => {
  savedEnv = { ...process.env }
  for (const name of Object.keys(process.env)) {
    if (/^(LINKEDIN_|REDDIT_|GMAIL_|SMTP_|META_|PINTEREST_|THREADS_|QUORA_|GOOGLE_)/.test(name)) delete process.env[name]
  }
  process.env.ZERNIO_API_KEY = 'sk_test_key'
  process.env.ENCRYPTION_KEY = crypto.randomBytes(32).toString('base64')
  process.env.NODE_ENV = 'test'
  Subscription.findOne = async ({ workspaceId }) => ({ workspaceId, plan: 'starter', status: 'active' })
  ApiConfig.findOne = ({ workspaceId }) => {
    const doc = DOCS[workspaceId] ? structuredClone(DOCS[workspaceId]) : null
    return { lean: async () => doc, then: (ok, fail) => Promise.resolve(doc).then(ok, fail) }
  }
  setConnectorStore(createMemoryStore())
  setCatalogStore(createMemoryCatalogStore())
})

afterEach(() => {
  Subscription.findOne = originals.subFindOne
  ApiConfig.findOne = originals.cfgFindOne
  process.env = savedEnv
  setConnectorStore()
  setCatalogStore()
})

function getChannels(workspaceId) {
  return new Promise((resolve, reject) => {
    const req = { method: 'GET', url: '/connect/channels', headers: {}, query: {}, body: {}, workspaceId }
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
    connectRouter(req, res, (err) => reject(err || new Error('no route')))
  })
}

const byId = (body) => Object.fromEntries(body.channels.map((c) => [c.id, c]))

test('every integration is listed once with group, method and help', async () => {
  const { status, body } = await getChannels('user_b')
  assert.equal(status, 200)
  const ids = body.channels.map((c) => c.id)
  assert.deepEqual([...ids].sort(), [...ALL_IDS].sort())
  assert.equal(new Set(ids).size, ids.length)
  for (const c of body.channels) {
    assert.ok(['Social', 'Email and Google', 'Marketplace', 'Guided'].includes(c.group), `${c.id} group`)
    assert.ok(['oneclick', 'token', 'guided', 'store'].includes(c.method), `${c.id} method`)
    assert.ok(c.help && c.help.steps.length > 0 && c.help.needs.length > 0 && c.help.unlocks, `${c.id} help`)
    assert.ok('status' in c && 'accounts' in c && 'available' in c, `${c.id} keeps existing fields`)
  }
  const c = byId(body)
  for (const id of ['tiktok', 'youtube', 'x', 'linkedin', 'reddit', 'gmail', 'google']) assert.equal(c[id].method, 'oneclick')
  for (const id of ['facebook', 'instagram', 'threads', 'pinterest']) assert.equal(c[id].method, 'token')
  for (const id of ['whop', 'etsy', 'gumroad', 'ebay']) {
    assert.equal(c[id].method, 'store')
    assert.equal(c[id].group, 'Marketplace')
    assert.ok(Array.isArray(c[id].fields) && c[id].fields.length > 0, `${id} fields`)
  }
  assert.equal(c.quora.method, 'guided')
  assert.equal(c.google.connectVia, 'gmail')
  assert.equal(c.facebook.configSection, 'meta')
})

test('statuses come from the workspace config flags', async () => {
  const a = byId((await getChannels('user_a')).body)
  for (const id of ['facebook', 'instagram', 'threads', 'pinterest', 'quora', 'linkedin', 'reddit', 'gmail', 'google']) {
    assert.equal(a[id].status, 'connected', id)
  }
  assert.equal(a.linkedin.appReady, true)
  assert.equal(a.reddit.appReady, true)
  assert.equal(a['linkedin-export'].status, 'not_applicable')

  const b = byId((await getChannels('user_b')).body)
  assert.equal(b.facebook.status, 'incomplete')
  assert.equal(b.pinterest.status, 'incomplete')
  assert.equal(b.threads.status, 'not_connected')
  assert.equal(b.quora.status, 'not_connected')
  assert.equal(b.google.status, 'not_connected')
  assert.equal(b.gmail.status, 'not_connected')
  assert.equal(b.linkedin.appReady, false)
})

test('payload never contains secret values', async () => {
  const text = JSON.stringify((await getChannels('user_a')).body)
  for (const secret of Object.values(SECRETS)) assert.equal(text.includes(secret), false, secret)
})

test('one workspace never sees another workspace\'s config', async () => {
  const a = JSON.stringify((await getChannels('user_a')).body)
  const b = JSON.stringify((await getChannels('user_b')).body)
  assert.equal(b.includes('alpha'), false)
  assert.equal(b.includes('a@example.com'), false)
  assert.equal(a.includes('meta-app-b'), false)
  const unknown = byId((await getChannels('user_c')).body)
  assert.equal(unknown.facebook.status, 'not_connected')
  assert.equal(unknown.reddit.status, 'not_connected')
})

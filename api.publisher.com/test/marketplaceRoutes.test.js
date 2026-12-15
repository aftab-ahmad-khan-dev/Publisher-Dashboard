// /api/marketplace routes: product CRUD, live store sync (mocked HTTP), isolation.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { Subscription } from '../src/models/Subscription.js'
import { setCatalogStore } from '../src/stores/catalogStore.js'
import { setWhopFetch } from '../src/stores/whop.js'
import { setEtsyFetch } from '../src/stores/etsy.js'
import { setGumroadFetch } from '../src/stores/gumroad.js'
import { setEbayFetch } from '../src/stores/ebay.js'
import marketplaceRouter from '../src/routes/marketplace.js'
import { createMemoryCatalogStore } from './_memoryCatalogStore.js'

const originals = { subFindOne: Subscription.findOne, subCreate: Subscription.create }
let catalog
let fetchLog

const subs = {
  user_a: { workspaceId: 'user_a', plan: 'starter', status: 'active', userEmail: 'a@example.com' },
  user_b: { workspaceId: 'user_b', plan: 'growth', status: 'active', userEmail: 'b@example.com' },
}

function mockJson(status, data) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  }
}

beforeEach(() => {
  catalog = createMemoryCatalogStore()
  setCatalogStore(catalog)
  fetchLog = []
  Subscription.findOne = async ({ workspaceId }) => subs[workspaceId] || null
  Subscription.create = async (doc) => ({ ...doc, save: async () => {} })

  setWhopFetch(async (url, opts = {}) => {
    fetchLog.push({ store: 'whop', url: String(url), method: opts.method || 'GET' })
    const auth = opts.headers?.Authorization || ''
    if (!auth.includes('good-key')) return mockJson(401, { error: 'unauthorized' })
    if (opts.method === 'POST' || opts.method === 'PATCH') {
      const body = opts.body ? JSON.parse(opts.body) : {}
      return mockJson(200, { id: 'prod_whop_1', title: body.title, description: body.description, visibility: body.visibility })
    }
    return mockJson(200, { id: 'prod_whop_1', title: 'Remote', description: 'Remote', visibility: 'visible' })
  })

  setEtsyFetch(async (url, opts = {}) => {
    fetchLog.push({ store: 'etsy', url: String(url), method: opts.method || 'GET' })
    if (!(opts.headers?.Authorization || '').includes('etsy-token')) return mockJson(401, {})
    if (opts.method === 'POST' && String(url).includes('/listings') && !String(url).match(/listings\/\d/)) {
      return mockJson(200, { listing_id: 555, title: 'Etsy item', description: 'd', state: 'draft' })
    }
    if (opts.method === 'PUT' && String(url).includes('/inventory')) return mockJson(200, { products: [] })
    if (opts.method === 'PATCH') return mockJson(200, { listing_id: 555, title: 'Etsy item', description: 'd', state: 'draft' })
    return mockJson(200, { listing_id: 555, title: 'Etsy item', description: 'd', state: 'draft' })
  })

  setGumroadFetch(async (url, opts = {}) => {
    fetchLog.push({ store: 'gumroad', url: String(url), method: opts.method || 'GET' })
    const body = opts.body ? String(opts.body) : ''
    if (!body.includes('gum-token') && !String(url).includes('gum-token')) return mockJson(401, { success: false })
    if (opts.method === 'POST') return mockJson(200, { success: true, product: { id: 'gum_1', name: 'G', description: '', price: 1000, published: true } })
    if (opts.method === 'PUT') return mockJson(200, { success: true, product: { id: 'gum_1', name: 'G', description: '', price: 1000, published: true } })
    return mockJson(200, { success: true, product: { id: 'gum_1', name: 'G', description: '', price: 1000, published: true } })
  })

  setEbayFetch(async (url, opts = {}) => {
    fetchLog.push({ store: 'ebay', url: String(url), method: opts.method || 'GET' })
    if (!(opts.headers?.Authorization || '').includes('ebay-token')) return mockJson(401, {})
    if (opts.method === 'PUT' && String(url).includes('/inventory_item/')) return mockJson(204, null)
    if (opts.method === 'POST' && String(url).endsWith('/offer')) return mockJson(200, { offerId: 'offer_1' })
    if (opts.method === 'POST' && String(url).includes('/publish')) return mockJson(200, { listingId: 'listing_1' })
    if (opts.method === 'PUT' && String(url).includes('/offer/')) return mockJson(204, null)
    return mockJson(200, { product: { title: 'eBay', description: 'd' } })
  })
})

afterEach(() => {
  Subscription.findOne = originals.subFindOne
  Subscription.create = originals.subCreate
  setCatalogStore()
  setWhopFetch()
  setEtsyFetch()
  setGumroadFetch()
  setEbayFetch()
})

function call(method, url, { body = {}, ws = 'user_a' } = {}) {
  const [path, qs = ''] = url.split('?')
  return new Promise((resolve, reject) => {
    const req = {
      method,
      url,
      path,
      headers: { 'x-user-email': subs[ws]?.userEmail || 'nobody@example.com' },
      query: Object.fromEntries(new URLSearchParams(qs)),
      body,
      workspaceId: ws,
      params: {},
    }
    const productMatch = path.match(/\/marketplace\/products\/([^/]+)/)
    if (productMatch) req.params.id = productMatch[1]
    const storeMatch = path.match(/\/marketplace\/stores\/([^/]+)/)
    if (storeMatch) req.params.store = storeMatch[1]

    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code
        return this
      },
      json(payload) {
        resolve({ status: this.statusCode, body: payload })
      },
    }
    marketplaceRouter(req, res, (err) => (err ? reject(err) : reject(new Error(`no route ${method} ${url}`))))
  })
}

const m = call

test('marketplace routes need an active plan with compose', async () => {
  const out = await m('GET', '/marketplace/products', { ws: 'user_none' })
  assert.equal(out.status, 403)
  assert.equal(out.body.code, 'PLAN_REQUIRED')
})

test('GET /marketplace/stores lists all four stores as live with credential fields', async () => {
  const out = await m('GET', '/marketplace/stores')
  assert.equal(out.status, 200)
  const byId = Object.fromEntries(out.body.stores.map((s) => [s.id, s]))
  for (const id of ['whop', 'etsy', 'gumroad', 'ebay']) {
    assert.equal(byId[id].comingSoon, false, id)
    assert.ok(Array.isArray(byId[id].fields) && byId[id].fields.length > 0, id)
  }
})

test('product CRUD is workspace scoped and never returns secrets', async () => {
  const created = await m('POST', '/marketplace/products', {
    body: { title: 'Leather wallet', price: 49.5, tags: ['leather'], status: 'active' },
  })
  assert.equal(created.status, 201)
  const id = created.body.product.id
  assert.equal(JSON.stringify(created.body).includes('apiKey'), false)
  assert.equal((await m('GET', '/marketplace/products', { ws: 'user_b' })).body.products.length, 0)
  assert.equal((await m('PATCH', `/marketplace/products/${id}`, { body: { title: 'Updated wallet' } })).status, 200)
  assert.equal((await m('DELETE', `/marketplace/products/${id}`)).body.deleted, true)
})

test('Whop sync create then update via mocked HTTP', async () => {
  const created = await m('POST', '/marketplace/products', {
    body: { title: 'Course', price: 99, description: 'Learn fast', status: 'active' },
  })
  const id = created.body.product.id
  const cred = await m('PUT', '/marketplace/stores/whop/credentials', {
    body: { apiKey: 'good-key-abc', accountId: 'biz_test', accountLabel: 'Test shop' },
  })
  assert.equal(cred.status, 200)
  assert.equal(JSON.stringify(cred.body).includes('good-key'), false)

  const sync = await m('POST', `/marketplace/products/${id}/sync`, { body: { stores: ['whop'] } })
  assert.equal(sync.status, 200, JSON.stringify(sync.body))
  assert.equal(sync.body.product.listings[0].externalId, 'prod_whop_1')
  assert.ok(fetchLog.some((f) => f.store === 'whop' && f.method === 'POST'))

  const sync2 = await m('POST', `/marketplace/products/${id}/sync`, { body: { stores: ['whop'] } })
  assert.equal(sync2.status, 200)
  assert.ok(fetchLog.some((f) => f.store === 'whop' && f.method === 'PATCH'))
})

test('Etsy sync works when shop credentials are saved', async () => {
  const created = await m('POST', '/marketplace/products', { body: { title: 'Print', price: 12, status: 'draft' } })
  const id = created.body.product.id
  const cred = await m('PUT', '/marketplace/stores/etsy/credentials', {
    body: { apiKey: 'etsy-token-xyz', appKey: 'etsy-app-key', accountId: '12345', taxonomyId: '69150467' },
  })
  assert.equal(cred.status, 200)
  const sync = await m('POST', `/marketplace/products/${id}/sync`, { body: { stores: ['etsy'] } })
  assert.equal(sync.body.ok, true, JSON.stringify(sync.body))
  assert.equal(sync.body.product.listings[0].externalId, '555')
  assert.ok(fetchLog.some((f) => f.store === 'etsy'))
})

test('Gumroad sync works with access token', async () => {
  const created = await m('POST', '/marketplace/products', { body: { title: 'Pack', price: 10, status: 'active' } })
  const id = created.body.product.id
  await m('PUT', '/marketplace/stores/gumroad/credentials', { body: { apiKey: 'gum-token-xyz' } })
  const sync = await m('POST', `/marketplace/products/${id}/sync`, { body: { stores: ['gumroad'] } })
  assert.equal(sync.body.ok, true, JSON.stringify(sync.body))
  assert.equal(sync.body.product.listings[0].externalId, 'gum_1')
})

test('eBay sync creates inventory, offer and publishes when active', async () => {
  const created = await m('POST', '/marketplace/products', { body: { title: 'Widget', price: 25, status: 'active' } })
  const id = created.body.product.id
  const cred = await m('PUT', '/marketplace/stores/ebay/credentials', {
    body: {
      apiKey: 'ebay-token-xyz',
      marketplaceId: 'EBAY_US',
      categoryId: '1234',
      paymentPolicyId: 'pay1',
      returnPolicyId: 'ret1',
      fulfillmentPolicyId: 'ful1',
      merchantLocationKey: 'warehouse1',
    },
  })
  assert.equal(cred.status, 200)
  const sync = await m('POST', `/marketplace/products/${id}/sync`, { body: { stores: ['ebay'] } })
  assert.equal(sync.body.ok, true, JSON.stringify(sync.body))
  assert.equal(sync.body.product.listings[0].externalId, 'listing_1')
  assert.ok(fetchLog.filter((f) => f.store === 'ebay').length >= 3)
})

test('sync without credentials returns NOT_CONNECTED', async () => {
  const created = await m('POST', '/marketplace/products', { body: { title: 'A', price: 1 } })
  const sync = await m('POST', `/marketplace/products/${created.body.product.id}/sync`, {
    body: { stores: ['whop'] },
  })
  assert.equal(sync.body.results[0].code, 'NOT_CONNECTED')
})

test('GET /marketplace/drift reports local out-of-date after an edit', async () => {
  const created = await m('POST', '/marketplace/products', {
    body: { title: 'Original', price: 10, status: 'active' },
  })
  const id = created.body.product.id
  await m('PUT', '/marketplace/stores/whop/credentials', { body: { apiKey: 'good-key-abc', accountId: 'biz_1' } })
  await m('POST', `/marketplace/products/${id}/sync`, { body: { stores: ['whop'] } })
  await m('PATCH', `/marketplace/products/${id}`, { body: { title: 'Changed' } })
  const drift = await m('GET', '/marketplace/drift')
  assert.ok(drift.body.items.some((i) => i.productId === id && i.localOutOfDate === true))
})

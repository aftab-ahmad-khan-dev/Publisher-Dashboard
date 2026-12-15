import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseProductInput, productHash, mapProduct } from '../src/stores/products.js'

test('parseProductInput requires title and non-negative price on create', () => {
  assert.equal(parseProductInput({}).ok, false)
  assert.equal(parseProductInput({ title: 'Hat', price: -1 }).ok, false)
  const ok = parseProductInput({ title: ' Hat ', price: '19.99', currency: 'usd' })
  assert.equal(ok.ok, true)
  assert.equal(ok.value.title, 'Hat')
  assert.equal(ok.value.price, 19.99)
  assert.equal(ok.value.currency, 'USD')
  assert.equal(ok.value.status, 'draft')
  assert.deepEqual(ok.value.images, [])
  assert.deepEqual(ok.value.tags, [])
})

test('parseProductInput rejects non-https images and overlong tags', () => {
  const badUrl = parseProductInput({
    title: 'A',
    price: 1,
    images: ['http://insecure.example/a.png'],
  })
  assert.equal(badUrl.ok, false)
  assert.equal(badUrl.field, 'images')

  const badTag = parseProductInput({
    title: 'A',
    price: 1,
    tags: ['this-tag-is-way-too-long-for-limit'],
  })
  assert.equal(badTag.ok, false)
  assert.equal(badTag.field, 'tags')
})

test('parseProductInput partial rejects empty patch', () => {
  const out = parseProductInput({}, { partial: true })
  assert.equal(out.ok, false)
})

test('parseProductInput accepts sku, quantity and package dimensions', () => {
  const ok = parseProductInput({
    title: 'Wallet',
    price: 40,
    sku: 'WAL-01',
    quantity: 12,
    weightGrams: 180,
    lengthCm: 11,
    widthCm: 8.5,
    heightCm: 2,
  })
  assert.equal(ok.ok, true)
  assert.equal(ok.value.sku, 'WAL-01')
  assert.equal(ok.value.quantity, 12)
  assert.equal(ok.value.weightGrams, 180)
  assert.equal(ok.value.lengthCm, 11)
  assert.equal(ok.value.widthCm, 8.5)
  assert.equal(ok.value.heightCm, 2)
})

test('parseProductInput rejects fractional quantity', () => {
  const out = parseProductInput({ title: 'A', price: 1, quantity: 1.5 })
  assert.equal(out.ok, false)
  assert.equal(out.field, 'quantity')
})

test('productHash is stable and changes when title changes', () => {
  const a = { title: 'A', description: '', price: 1, currency: 'USD', images: [], tags: [], status: 'draft' }
  const b = { ...a }
  assert.equal(productHash(a), productHash(b))
  b.title = 'B'
  assert.notEqual(productHash(a), productHash(b))
})

test('mapProduct never includes secrets and marks outOfDate from contentHash', () => {
  const product = {
    _id: 'p1',
    title: 'Mug',
    description: '',
    price: 12,
    currency: 'USD',
    images: [],
    tags: [],
    status: 'active',
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-02'),
  }
  const listings = [
    {
      store: 'whop',
      status: 'synced',
      externalId: 'prod_x',
      lastSyncedAt: new Date('2026-01-02'),
      lastError: '',
      lastErrorCode: '',
      contentHash: 'stale',
      syncStartedAt: null,
    },
  ]
  const mapped = mapProduct(product, listings)
  assert.equal(mapped.id, 'p1')
  assert.equal(mapped.listings[0].outOfDate, true)
  assert.equal(mapped.listings[0].externalId, 'prod_x')
  assert.equal('secretData' in mapped, false)
  assert.equal('apiKey' in mapped.listings[0], false)
})

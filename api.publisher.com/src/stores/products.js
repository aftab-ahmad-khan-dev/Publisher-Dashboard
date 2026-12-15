/**
 * Product validation, hashing and API shapes for the Marketplace catalog.
 * Pure functions: no database, no network.
 */
import crypto from 'node:crypto'

export const PRODUCT_STATUSES = ['draft', 'active', 'archived']
export const PRODUCT_LIMITS = {
  title: 140,
  description: 5000,
  images: 10,
  imageUrl: 2048,
  tags: 13,
  tag: 20,
  maxPrice: 1_000_000,
  sku: 100,
  maxQuantity: 999_999,
  maxWeightGrams: 1_000_000,
  maxDimensionCm: 10_000,
}

const FIELDS = [
  'title',
  'description',
  'price',
  'currency',
  'images',
  'tags',
  'status',
  'sku',
  'quantity',
  'weightGrams',
  'lengthCm',
  'widthCm',
  'heightCm',
]

function parseNonNegNumber(raw, { field, max, allowEmpty = false }) {
  if (raw === '' || raw == null) {
    if (allowEmpty) return { ok: true, value: 0 }
    return fail(field, `Enter a ${field}.`)
  }
  const n = typeof raw === 'string' && raw.trim() ? Number(raw) : raw
  if (typeof n !== 'number' || !Number.isFinite(n) || n < 0) return fail(field, `Enter a ${field} of 0 or more.`)
  if (n > max) return fail(field, `That ${field} is too high.`)
  return { ok: true, value: Math.round(n * 1000) / 1000 }
}

function fail(field, error) {
  return { ok: false, code: 'VALIDATION', field, error }
}

function cleanText(value) {
  return typeof value === 'string' ? value.replace(/\r\n/g, '\n').trim() : value
}

function isHttpsUrl(value) {
  try {
    const u = new URL(value)
    return u.protocol === 'https:' && Boolean(u.hostname)
  } catch {
    return false
  }
}

/**
 * Validate a create body (partial = false) or a PATCH body (partial = true).
 * Returns { ok: true, value } with only known fields, or { ok: false, code, field, error }.
 */
export function parseProductInput(body, { partial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return fail('', 'Send the product as a JSON object.')
  const value = {}
  const has = (k) => Object.hasOwn(body, k) && body[k] !== undefined

  if (has('title') || !partial) {
    const title = cleanText(body.title)
    if (typeof title !== 'string' || !title) return fail('title', 'Add a title.')
    if (title.length > PRODUCT_LIMITS.title) return fail('title', `Keep the title to ${PRODUCT_LIMITS.title} characters.`)
    value.title = title
  }

  if (has('description')) {
    const description = cleanText(body.description)
    if (typeof description !== 'string') return fail('description', 'The description must be text.')
    if (description.length > PRODUCT_LIMITS.description) {
      return fail('description', `Keep the description to ${PRODUCT_LIMITS.description} characters.`)
    }
    value.description = description
  } else if (!partial) value.description = ''

  if (has('price') || !partial) {
    const price = typeof body.price === 'string' && body.price.trim() ? Number(body.price) : body.price
    if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) return fail('price', 'Enter a price of 0 or more.')
    if (price > PRODUCT_LIMITS.maxPrice) return fail('price', 'That price is too high.')
    if (Math.round(price * 100) !== Math.round(price * 100 * 1000) / 1000) {
      return fail('price', 'Use at most two decimal places.')
    }
    value.price = Math.round(price * 100) / 100
  }

  if (has('currency') || !partial) {
    const currency = String(body.currency ?? 'USD').trim().toUpperCase()
    if (!/^[A-Z]{3}$/.test(currency)) return fail('currency', 'Use a three-letter currency code, such as USD.')
    value.currency = currency
  }

  if (has('images')) {
    if (!Array.isArray(body.images)) return fail('images', 'Images must be a list of links.')
    const images = [...new Set(body.images.map(cleanText).filter(Boolean))]
    if (images.length > PRODUCT_LIMITS.images) return fail('images', `Add up to ${PRODUCT_LIMITS.images} images.`)
    for (const url of images) {
      if (typeof url !== 'string' || url.length > PRODUCT_LIMITS.imageUrl || !isHttpsUrl(url)) {
        return fail('images', 'Each image must be an https link.')
      }
    }
    value.images = images
  } else if (!partial) value.images = []

  if (has('tags')) {
    if (!Array.isArray(body.tags)) return fail('tags', 'Tags must be a list.')
    const seen = new Set()
    const tags = []
    for (const raw of body.tags) {
      if (typeof raw !== 'string') return fail('tags', 'Each tag must be text.')
      const tag = raw.trim().replace(/^#+/, '').replace(/\s+/g, ' ')
      if (!tag) continue
      if (tag.length > PRODUCT_LIMITS.tag) return fail('tags', `Keep each tag to ${PRODUCT_LIMITS.tag} characters.`)
      if (seen.has(tag.toLowerCase())) continue
      seen.add(tag.toLowerCase())
      tags.push(tag)
    }
    if (tags.length > PRODUCT_LIMITS.tags) return fail('tags', `Add up to ${PRODUCT_LIMITS.tags} tags.`)
    value.tags = tags
  } else if (!partial) value.tags = []

  if (has('status') || !partial) {
    const status = body.status ?? 'draft'
    if (!PRODUCT_STATUSES.includes(status)) return fail('status', 'Status must be draft, active or archived.')
    value.status = status
  }

  if (has('sku') || !partial) {
    const sku = cleanText(body.sku ?? '')
    if (typeof sku !== 'string') return fail('sku', 'SKU must be text.')
    if (sku.length > PRODUCT_LIMITS.sku) return fail('sku', `Keep the SKU to ${PRODUCT_LIMITS.sku} characters.`)
    value.sku = sku
  }

  if (has('quantity') || !partial) {
    const qty = parseNonNegNumber(body.quantity ?? 1, {
      field: 'quantity',
      max: PRODUCT_LIMITS.maxQuantity,
      allowEmpty: partial,
    })
    if (!qty.ok) return qty
    if (!Number.isInteger(qty.value)) return fail('quantity', 'Quantity must be a whole number.')
    value.quantity = qty.value
  }

  for (const [key, max] of [
    ['weightGrams', PRODUCT_LIMITS.maxWeightGrams],
    ['lengthCm', PRODUCT_LIMITS.maxDimensionCm],
    ['widthCm', PRODUCT_LIMITS.maxDimensionCm],
    ['heightCm', PRODUCT_LIMITS.maxDimensionCm],
  ]) {
    if (has(key) || !partial) {
      const out = parseNonNegNumber(body[key] ?? 0, { field: key, max, allowEmpty: true })
      if (!out.ok) return out
      value[key] = out.value
    }
  }

  if (partial && !Object.keys(value).length) return fail('', 'Nothing to update.')
  return { ok: true, value }
}

/** Stable hash of the fields a store listing is built from. */
export function productHash(product) {
  const canonical = {}
  for (const k of FIELDS) {
    const v = product[k]
    canonical[k] = Array.isArray(v) ? [...v] : v ?? null
  }
  return crypto.createHash('sha256').update(JSON.stringify(canonical)).digest('hex')
}

/** API shape of a listing. Never includes secrets; externalId is the store's public id. */
export function mapListing(listing, product) {
  const synced = listing.status === 'synced'
  return {
    store: listing.store,
    status: listing.status,
    externalId: listing.externalId || '',
    lastSyncedAt: listing.lastSyncedAt ? new Date(listing.lastSyncedAt).toISOString() : null,
    lastError: listing.lastError || '',
    lastErrorCode: listing.lastErrorCode || '',
    outOfDate: Boolean(synced && product && listing.contentHash && listing.contentHash !== productHash(product)),
    syncing: Boolean(listing.syncStartedAt),
  }
}

export function mapProduct(product, listings = []) {
  return {
    id: String(product._id),
    title: product.title,
    description: product.description || '',
    price: product.price,
    currency: product.currency || 'USD',
    images: product.images || [],
    tags: product.tags || [],
    status: product.status || 'draft',
    sku: product.sku || '',
    quantity: product.quantity ?? 1,
    weightGrams: product.weightGrams ?? 0,
    lengthCm: product.lengthCm ?? 0,
    widthCm: product.widthCm ?? 0,
    heightCm: product.heightCm ?? 0,
    createdAt: product.createdAt ? new Date(product.createdAt).toISOString() : null,
    updatedAt: product.updatedAt ? new Date(product.updatedAt).toISOString() : null,
    listings: listings.map((l) => mapListing(l, product)),
  }
}

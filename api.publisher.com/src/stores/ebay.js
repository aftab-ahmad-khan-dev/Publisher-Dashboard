/**
 * eBay Sell Inventory API adapter.
 * Flow: createOrReplaceInventoryItem -> createOffer (or update) -> publishOffer when active.
 * Credentials: user OAuth token (encrypted) plus business policy ids and location in metadata.
 */
import { catalogStore } from './catalogStore.js'
import { StoreError, notConnected } from './errors.js'
import { storeRequest, truncate } from './storeHttp.js'

const BASE = 'https://api.ebay.com/sell/inventory/v1'
const LABEL = 'eBay'

let http = globalThis.fetch.bind(globalThis)
export function setEbayFetch(fn) {
  http = fn || globalThis.fetch.bind(globalThis)
}

function skuFor(product) {
  return `ps-${String(product._id)}`.slice(0, 50)
}

async function requireCreds(workspaceId) {
  const cred = await catalogStore().getCredential(workspaceId, 'ebay')
  if (!cred?.apiKey) throw notConnected(LABEL)
  const m = cred.metadata || {}
  const needed = [
    'marketplaceId',
    'categoryId',
    'paymentPolicyId',
    'returnPolicyId',
    'fulfillmentPolicyId',
    'merchantLocationKey',
  ]
  for (const key of needed) {
    if (!m[key]) {
      throw new StoreError(
        'VALIDATION',
        'Save eBay marketplace, category, policy ids and inventory location with your credentials before syncing.',
        { status: 400 },
      )
    }
  }
  return { ...cred, ...m }
}

async function ebayRequest(token, method, path, body, { allowEmpty = false } = {}) {
  const data = await storeRequest({
    http,
    url: `${BASE}${path}`,
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Language': 'en-US',
      'Content-Type': 'application/json',
    },
    body,
    label: LABEL,
  })
  if (allowEmpty && (data == null || data === '')) return {}
  return data || {}
}

function inventoryBody(product) {
  const images = (product.images || []).filter(Boolean).slice(0, 12)
  const qty =
    product.status === 'archived'
      ? 0
      : Number.isFinite(product.quantity)
        ? Math.max(0, Math.floor(product.quantity))
        : 1
  const body = {
    availability: { shipToLocationAvailability: { quantity: qty } },
    condition: 'NEW',
    product: {
      title: truncate(product.title, 80),
      description: truncate(product.description || product.title, 4000),
      aspects: {},
      ...(images.length ? { imageUrls: images } : {}),
    },
  }
  const weight = Number(product.weightGrams)
  const length = Number(product.lengthCm)
  const width = Number(product.widthCm)
  const height = Number(product.heightCm)
  if (weight > 0 || length > 0 || width > 0 || height > 0) {
    body.packageWeightAndSize = {
      ...(weight > 0 ? { weight: { value: weight, unit: 'GRAM' } } : {}),
      ...(length > 0 || width > 0 || height > 0
        ? {
            dimensions: {
              length: length || 1,
              width: width || 1,
              height: height || 1,
              unit: 'CENTIMETER',
            },
          }
        : {}),
    }
  }
  return body
}

function offerBody(product, cred, sku) {
  const qty =
    product.status === 'archived'
      ? 0
      : Number.isFinite(product.quantity)
        ? Math.max(0, Math.floor(product.quantity))
        : 1
  return {
    sku,
    marketplaceId: cred.marketplaceId,
    format: 'FIXED_PRICE',
    availableQuantity: qty,
    categoryId: String(cred.categoryId),
    listingDuration: 'GTC',
    listingPolicies: {
      paymentPolicyId: String(cred.paymentPolicyId),
      returnPolicyId: String(cred.returnPolicyId),
      fulfillmentPolicyId: String(cred.fulfillmentPolicyId),
    },
    merchantLocationKey: String(cred.merchantLocationKey),
    pricingSummary: {
      price: { value: Number(product.price).toFixed(2), currency: String(product.currency || 'USD') },
    },
  }
}

function normalizeRemote(product, meta = {}) {
  return {
    id: meta.listingId || meta.offerId || '',
    title: product.title,
    description: product.description || '',
    price: Number(product.price),
    sku: meta.sku || '',
    offerId: meta.offerId || '',
    listingId: meta.listingId || '',
  }
}

export function createEbayAdapter() {
  return {
    id: 'ebay',
    label: LABEL,
    comingSoon: false,

    async connectStatus(workspaceId) {
      const conn = await catalogStore().getConnection(workspaceId, 'ebay')
      if (!conn) return { connected: false, accountLabel: '', accountId: '' }
      return {
        connected: true,
        accountLabel: conn.accountLabel || '',
        accountId: conn.accountId || '',
        connectedAt: conn.connectedAt ? new Date(conn.connectedAt).toISOString() : null,
      }
    },

    async createListing(workspaceId, product) {
      const cred = await requireCreds(workspaceId)
      const sku = skuFor(product)
      await ebayRequest(cred.apiKey, 'PUT', `/inventory_item/${encodeURIComponent(sku)}`, inventoryBody(product), {
        allowEmpty: true,
      })
      const offer = await ebayRequest(cred.apiKey, 'POST', '/offer', offerBody(product, cred, sku))
      const offerId = String(offer.offerId || offer.offer_id || '')
      if (!offerId) throw new StoreError('STORE_API', 'eBay created an offer but returned no id.', { status: 502 })

      let listingId = ''
      if (product.status === 'active') {
        const published = await ebayRequest(cred.apiKey, 'POST', `/offer/${encodeURIComponent(offerId)}/publish`, null)
        listingId = String(published.listingId || published.listing_id || '')
      }

      const meta = { sku, offerId, listingId }
      return {
        externalId: listingId || offerId,
        syncedFields: normalizeRemote(product, meta),
        metadata: meta,
      }
    },

    async updateListing(workspaceId, product, listing) {
      const cred = await requireCreds(workspaceId)
      const sku = listing.metadata?.sku || skuFor(product)
      const offerId = listing.metadata?.offerId || (listing.externalId?.startsWith('ps-') ? '' : listing.externalId)

      await ebayRequest(cred.apiKey, 'PUT', `/inventory_item/${encodeURIComponent(sku)}`, inventoryBody(product), {
        allowEmpty: true,
      })

      let nextOfferId = offerId
      if (offerId) {
        await ebayRequest(
          cred.apiKey,
          'PUT',
          `/offer/${encodeURIComponent(offerId)}`,
          offerBody(product, cred, sku),
          { allowEmpty: true },
        )
      } else {
        const offer = await ebayRequest(cred.apiKey, 'POST', '/offer', offerBody(product, cred, sku))
        nextOfferId = String(offer.offerId || '')
      }

      let listingId = listing.metadata?.listingId || ''
      if (product.status === 'active' && nextOfferId && !listingId) {
        const published = await ebayRequest(
          cred.apiKey,
          'POST',
          `/offer/${encodeURIComponent(nextOfferId)}/publish`,
          null,
        )
        listingId = String(published.listingId || '')
      }

      const meta = { sku, offerId: nextOfferId, listingId }
      return {
        externalId: listingId || nextOfferId || listing.externalId,
        syncedFields: normalizeRemote(product, meta),
        metadata: meta,
      }
    },

    async getListing(workspaceId, listing) {
      const cred = await requireCreds(workspaceId)
      const sku = listing.metadata?.sku
      if (!sku) return null
      const raw = await ebayRequest(cred.apiKey, 'GET', `/inventory_item/${encodeURIComponent(sku)}`)
      const product = raw.product || {}
      return {
        id: listing.externalId || '',
        title: product.title || '',
        description: product.description || '',
        sku,
      }
    },

    async detectDrift(workspaceId, listing) {
      const remote = await this.getListing(workspaceId, listing)
      if (!remote) return { drifted: false, remote: null, fields: [] }
      const expected = listing.syncedFields || {}
      const fields = []
      for (const key of ['title', 'description']) {
        if (String(expected[key] ?? '') !== String(remote[key] ?? '')) fields.push(key)
      }
      return { drifted: fields.length > 0, remote, fields }
    },
  }
}

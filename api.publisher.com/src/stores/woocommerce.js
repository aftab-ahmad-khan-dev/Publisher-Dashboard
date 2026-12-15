/**
 * WooCommerce REST API adapter (products).
 * Credentials: store URL + consumer key/secret (encrypted).
 */
import { catalogStore } from './catalogStore.js'
import { StoreError, notConnected } from './errors.js'
import { storeRequest, truncate, toCents } from './storeHttp.js'

const LABEL = 'WooCommerce'

let http = globalThis.fetch.bind(globalThis)
export function setWooCommerceFetch(fn) {
  http = fn || globalThis.fetch.bind(globalThis)
}

function normalizeStoreUrl(raw) {
  let u = String(raw || '').trim().replace(/\/+$/, '')
  if (!u) return ''
  if (!/^https?:\/\//i.test(u)) u = `https://${u}`
  return u
}

async function requireCreds(workspaceId) {
  const cred = await catalogStore().getCredential(workspaceId, 'woocommerce')
  const storeUrl = normalizeStoreUrl(cred?.accountId || cred?.metadata?.storeUrl)
  const consumerSecret = cred?.consumerSecret || cred?.secrets?.consumerSecret
  if (!cred?.apiKey || !consumerSecret || !storeUrl) throw notConnected(LABEL)
  return { ...cred, storeUrl, consumerSecret }
}

function authHeader(key, secret) {
  const token = Buffer.from(`${key}:${secret}`).toString('base64')
  return { Authorization: `Basic ${token}` }
}

function toProductBody(product) {
  const status = product.status === 'active' ? 'publish' : 'draft'
  const cents = toCents(product.price)
  const qty = Number.isFinite(product.quantity) ? Math.max(0, Math.floor(product.quantity)) : 1
  const weight = Number(product.weightGrams) > 0 ? String(product.weightGrams / 1000) : undefined
  const length = Number(product.lengthCm) > 0 ? String(product.lengthCm) : undefined
  const width = Number(product.widthCm) > 0 ? String(product.widthCm) : undefined
  const height = Number(product.heightCm) > 0 ? String(product.heightCm) : undefined
  const dims = length || width || height ? { length: length || '0', width: width || '0', height: height || '0' } : undefined
  return {
    name: truncate(product.title, 200),
    description: truncate(product.description || '', 50_000),
    type: 'simple',
    regular_price: (cents / 100).toFixed(2),
    status,
    sku: truncate(product.sku || '', 100) || undefined,
    manage_stock: true,
    stock_quantity: qty,
    ...(weight ? { weight } : {}),
    ...(dims ? { dimensions: dims } : {}),
    tags: (product.tags || []).slice(0, 20).map((name) => ({ name: String(name) })),
  }
}

function normalizeRemote(raw) {
  const product = raw?.product || raw
  if (!product || typeof product !== 'object') return null
  return {
    id: String(product.id || ''),
    name: product.name || '',
    description: product.description || '',
    price: product.regular_price != null ? Number(product.regular_price) : null,
    published: product.status === 'publish',
  }
}

export function createWooCommerceAdapter() {
  return {
    id: 'woocommerce',
    label: LABEL,
    comingSoon: false,

    async connectStatus(workspaceId) {
      const conn = await catalogStore().getConnection(workspaceId, 'woocommerce')
      if (!conn) return { connected: false, accountLabel: '', accountId: '' }
      return {
        connected: true,
        accountLabel: conn.accountLabel || conn.accountId || '',
        accountId: conn.accountId || '',
        connectedAt: conn.connectedAt ? new Date(conn.connectedAt).toISOString() : null,
      }
    },

    async createListing(workspaceId, product) {
      const cred = await requireCreds(workspaceId)
      const created = await storeRequest({
        http,
        url: `${cred.storeUrl}/wp-json/wc/v3/products`,
        method: 'POST',
        headers: authHeader(cred.apiKey, cred.consumerSecret),
        body: toProductBody(product),
        label: LABEL,
      })
      const remote = normalizeRemote(created)
      if (!remote?.id) {
        throw new StoreError('STORE_API', 'WooCommerce created a product but returned no id.', { status: 502 })
      }
      return { externalId: remote.id, syncedFields: remote, metadata: { storeUrl: cred.storeUrl } }
    },

    async updateListing(workspaceId, product, listing) {
      const cred = await requireCreds(workspaceId)
      if (!listing?.externalId) {
        throw new StoreError('VALIDATION', 'This product has no WooCommerce product id yet. Sync create first.', {
          status: 400,
        })
      }
      const updated = await storeRequest({
        http,
        url: `${cred.storeUrl}/wp-json/wc/v3/products/${listing.externalId}`,
        method: 'PUT',
        headers: authHeader(cred.apiKey, cred.consumerSecret),
        body: toProductBody(product),
        label: LABEL,
      })
      const remote = normalizeRemote(updated) || {
        id: listing.externalId,
        name: product.title,
        description: product.description || '',
        price: Number(product.price),
      }
      return {
        externalId: remote.id || listing.externalId,
        syncedFields: remote,
        metadata: { ...(listing.metadata || {}), storeUrl: cred.storeUrl },
      }
    },

    async getListing(workspaceId, listing) {
      const cred = await requireCreds(workspaceId)
      if (!listing?.externalId) return null
      const data = await storeRequest({
        http,
        url: `${cred.storeUrl}/wp-json/wc/v3/products/${listing.externalId}`,
        method: 'GET',
        headers: authHeader(cred.apiKey, cred.consumerSecret),
        label: LABEL,
      })
      return normalizeRemote(data)
    },
  }
}

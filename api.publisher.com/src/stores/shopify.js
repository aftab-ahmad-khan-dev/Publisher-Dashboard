/**
 * Shopify Admin REST adapter (products).
 * Credentials: Admin API access token + shop domain (encrypted token).
 */
import { catalogStore } from './catalogStore.js'
import { StoreError, notConnected } from './errors.js'
import { storeRequest, truncate, toCents } from './storeHttp.js'

const LABEL = 'Shopify'
const API_VERSION = '2024-10'

let http = globalThis.fetch.bind(globalThis)
export function setShopifyFetch(fn) {
  http = fn || globalThis.fetch.bind(globalThis)
}

function normalizeShopDomain(raw) {
  let d = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
  if (d && !d.includes('.')) d = `${d}.myshopify.com`
  return d
}

async function requireCreds(workspaceId) {
  const cred = await catalogStore().getCredential(workspaceId, 'shopify')
  const shop = normalizeShopDomain(cred?.accountId || cred?.metadata?.shopDomain)
  if (!cred?.apiKey || !shop) throw notConnected(LABEL)
  return { ...cred, shop }
}

function baseUrl(shop) {
  return `https://${shop}/admin/api/${API_VERSION}`
}

function authHeaders(token) {
  return {
    'X-Shopify-Access-Token': token,
  }
}

function toProductBody(product) {
  const status = product.status === 'active' ? 'active' : 'draft'
  const cents = toCents(product.price)
  const qty = Number.isFinite(product.quantity) ? Math.max(0, Math.floor(product.quantity)) : 1
  const weight = Number(product.weightGrams) > 0 ? Number(product.weightGrams) : undefined
  return {
    product: {
      title: truncate(product.title, 255),
      body_html: truncate(product.description || '', 50_000),
      status,
      variants: [
        {
          price: (cents / 100).toFixed(2),
          sku: truncate(product.sku || '', 100) || undefined,
          inventory_quantity: qty,
          ...(weight != null ? { weight, weight_unit: 'g' } : {}),
        },
      ],
      tags: (product.tags || []).slice(0, 40).join(', '),
    },
  }
}

function normalizeRemote(raw) {
  const product = raw?.product || raw
  if (!product || typeof product !== 'object') return null
  const variant = Array.isArray(product.variants) ? product.variants[0] : null
  return {
    id: String(product.id || ''),
    name: product.title || '',
    description: product.body_html || '',
    price: variant?.price != null ? Number(variant.price) : null,
    published: product.status === 'active',
  }
}

export function createShopifyAdapter() {
  return {
    id: 'shopify',
    label: LABEL,
    comingSoon: false,

    async connectStatus(workspaceId) {
      const conn = await catalogStore().getConnection(workspaceId, 'shopify')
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
        url: `${baseUrl(cred.shop)}/products.json`,
        method: 'POST',
        headers: authHeaders(cred.apiKey),
        body: toProductBody(product),
        label: LABEL,
      })
      const remote = normalizeRemote(created)
      if (!remote?.id) {
        throw new StoreError('STORE_API', 'Shopify created a product but returned no id.', { status: 502 })
      }
      return { externalId: remote.id, syncedFields: remote, metadata: { shop: cred.shop } }
    },

    async updateListing(workspaceId, product, listing) {
      const cred = await requireCreds(workspaceId)
      if (!listing?.externalId) {
        throw new StoreError('VALIDATION', 'This product has no Shopify product id yet. Sync create first.', {
          status: 400,
        })
      }
      const updated = await storeRequest({
        http,
        url: `${baseUrl(cred.shop)}/products/${listing.externalId}.json`,
        method: 'PUT',
        headers: authHeaders(cred.apiKey),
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
        metadata: { ...(listing.metadata || {}), shop: cred.shop },
      }
    },

    async getListing(workspaceId, listing) {
      const cred = await requireCreds(workspaceId)
      if (!listing?.externalId) return null
      const data = await storeRequest({
        http,
        url: `${baseUrl(cred.shop)}/products/${listing.externalId}.json`,
        method: 'GET',
        headers: authHeaders(cred.apiKey),
        label: LABEL,
      })
      return normalizeRemote(data)
    },
  }
}

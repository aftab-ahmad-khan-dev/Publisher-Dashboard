/**
 * Gumroad API v2 adapter.
 * Credentials: access token (encrypted). Creates/updates products with price in cents.
 */
import { catalogStore } from './catalogStore.js'
import { StoreError, notConnected } from './errors.js'
import { storeRequest, truncate, toCents } from './storeHttp.js'

const BASE = 'https://api.gumroad.com/v2'
const LABEL = 'Gumroad'

let http = globalThis.fetch.bind(globalThis)
export function setGumroadFetch(fn) {
  http = fn || globalThis.fetch.bind(globalThis)
}

async function requireCreds(workspaceId) {
  const cred = await catalogStore().getCredential(workspaceId, 'gumroad')
  if (!cred?.apiKey) throw notConnected(LABEL)
  return cred
}

function toProductBody(product, accessToken) {
  const draft = product.status !== 'active'
  return {
    access_token: accessToken,
    name: truncate(product.title, 200),
    description: truncate(product.description || '', 50_000),
    price: toCents(product.price),
    price_currency_type: String(product.currency || 'USD').toLowerCase(),
    native_type: 'digital',
    draft: draft ? 'true' : 'false',
    published: draft ? 'false' : 'true',
    tags: (product.tags || []).slice(0, 13),
  }
}

function normalizeRemote(raw) {
  const product = raw?.product || raw
  if (!product || typeof product !== 'object') return null
  return {
    id: String(product.id || ''),
    name: product.name || '',
    description: product.description || '',
    price: product.price != null ? Number(product.price) / 100 : null,
    published: Boolean(product.published),
  }
}

async function gumroadRequest(method, path, body) {
  const data = await storeRequest({
    http,
    url: `${BASE}${path}`,
    method,
    headers: {},
    body,
    bodyMode: 'form',
    label: LABEL,
  })
  if (data && data.success === false) {
    throw new StoreError('STORE_API', 'Gumroad could not complete this request. Try again in a moment.', {
      status: 502,
    })
  }
  return data
}

export function createGumroadAdapter() {
  return {
    id: 'gumroad',
    label: LABEL,
    comingSoon: false,

    async connectStatus(workspaceId) {
      const conn = await catalogStore().getConnection(workspaceId, 'gumroad')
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
      const created = await gumroadRequest('POST', '/products', toProductBody(product, cred.apiKey))
      const remote = normalizeRemote(created)
      if (!remote?.id) throw new StoreError('STORE_API', 'Gumroad created a product but returned no id.', { status: 502 })
      return { externalId: remote.id, syncedFields: remote, metadata: {} }
    },

    async updateListing(workspaceId, product, listing) {
      const cred = await requireCreds(workspaceId)
      if (!listing?.externalId) {
        throw new StoreError('VALIDATION', 'This product has no Gumroad product id yet. Sync create first.', {
          status: 400,
        })
      }
      const updated = await gumroadRequest(
        'PUT',
        `/products/${listing.externalId}`,
        toProductBody(product, cred.apiKey),
      )
      const remote = normalizeRemote(updated) || {
        id: listing.externalId,
        name: product.title,
        description: product.description || '',
        price: Number(product.price),
      }
      return { externalId: remote.id || listing.externalId, syncedFields: remote, metadata: listing.metadata || {} }
    },

    async getListing(workspaceId, listing) {
      const cred = await requireCreds(workspaceId)
      if (!listing?.externalId) return null
      const q = new URLSearchParams({ access_token: cred.apiKey }).toString()
      const data = await storeRequest({
        http,
        url: `${BASE}/products/${listing.externalId}?${q}`,
        method: 'GET',
        headers: {},
        label: LABEL,
      })
      if (data && data.success === false) {
        throw new StoreError('STORE_API', 'Gumroad could not complete this request. Try again in a moment.', {
          status: 502,
        })
      }
      return normalizeRemote(data)
    },

    async detectDrift(workspaceId, listing) {
      const remote = await this.getListing(workspaceId, listing)
      if (!remote) return { drifted: false, remote: null, fields: [] }
      const expected = listing.syncedFields || {}
      const fields = []
      if (String(expected.name ?? '') !== String(remote.name ?? '')) fields.push('name')
      if (String(expected.description ?? '') !== String(remote.description ?? '')) fields.push('description')
      return { drifted: fields.length > 0, remote, fields }
    },
  }
}

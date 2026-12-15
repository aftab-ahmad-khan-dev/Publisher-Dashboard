/**
 * Etsy Open API v3 adapter.
 * Credentials: OAuth access token + app x-api-key (encrypted), shop id + taxonomy id (metadata).
 * Creates draft listings; price/qty go on create (inventory is created automatically).
 */
import { catalogStore } from './catalogStore.js'
import { StoreError, notConnected } from './errors.js'
import { storeRequest, truncate } from './storeHttp.js'

const BASE = 'https://openapi.etsy.com/v3/application'
const LABEL = 'Etsy'

let http = globalThis.fetch.bind(globalThis)
export function setEtsyFetch(fn) {
  http = fn || globalThis.fetch.bind(globalThis)
}

async function requireCreds(workspaceId) {
  const cred = await catalogStore().getCredential(workspaceId, 'etsy')
  if (!cred?.apiKey || !cred?.appKey || !cred?.accountId) throw notConnected(LABEL)
  const taxonomyId = cred.metadata?.taxonomyId || cred.taxonomyId
  if (!taxonomyId) {
    throw new StoreError('VALIDATION', 'Save an Etsy taxonomy id with your shop credentials before syncing.', {
      status: 400,
    })
  }
  return { ...cred, taxonomyId: String(taxonomyId) }
}

function toListingBody(product, taxonomyId) {
  const qty = Number.isFinite(product.quantity) ? Math.max(1, Math.floor(product.quantity)) : 999
  return {
    title: truncate(product.title, 140),
    description: truncate(product.description || product.title, 100_000),
    price: Number(product.price),
    quantity: qty,
    who_made: 'i_did',
    when_made: 'made_to_order',
    taxonomy_id: Number(taxonomyId),
    type: 'download',
    is_supply: false,
    should_auto_renew: true,
  }
}

function normalizeRemote(raw) {
  if (!raw || typeof raw !== 'object') return null
  const listing = raw.listing || raw
  return {
    id: String(listing.listing_id || listing.id || ''),
    title: listing.title || '',
    description: listing.description || '',
    state: listing.state || '',
    price: listing.price?.amount != null ? listing.price.amount / (listing.price.divisor || 100) : listing.price,
  }
}

async function etsyRequest(cred, method, path, body) {
  return storeRequest({
    http,
    url: `${BASE}${path}`,
    method,
    headers: {
      'x-api-key': cred.appKey,
      Authorization: `Bearer ${cred.apiKey}`,
    },
    body,
    label: LABEL,
  })
}

export function createEtsyAdapter() {
  return {
    id: 'etsy',
    label: LABEL,
    comingSoon: false,

    async connectStatus(workspaceId) {
      const conn = await catalogStore().getConnection(workspaceId, 'etsy')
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
      const created = await etsyRequest(
        cred,
        'POST',
        `/shops/${cred.accountId}/listings`,
        toListingBody(product, cred.taxonomyId),
      )
      const remote = normalizeRemote(created)
      if (!remote?.id) throw new StoreError('STORE_API', 'Etsy created a listing but returned no id.', { status: 502 })
      return { externalId: remote.id, syncedFields: remote, metadata: { shopId: cred.accountId } }
    },

    async updateListing(workspaceId, product, listing) {
      const cred = await requireCreds(workspaceId)
      if (!listing?.externalId) {
        throw new StoreError('VALIDATION', 'This product has no Etsy listing id yet. Sync create first.', {
          status: 400,
        })
      }
      const body = {
        title: truncate(product.title, 140),
        description: truncate(product.description || product.title, 100_000),
        taxonomy_id: Number(cred.taxonomyId),
      }
      const updated = await etsyRequest(cred, 'PATCH', `/shops/${cred.accountId}/listings/${listing.externalId}`, body)
      // Price lives on inventory for existing listings.
      const qty = Number.isFinite(product.quantity) ? Math.max(1, Math.floor(product.quantity)) : 999
      await etsyRequest(cred, 'PUT', `/listings/${listing.externalId}/inventory`, {
        products: [
          {
            sku: truncate(product.sku || `ps-${product._id}`, 32),
            offerings: [{ price: Number(product.price), quantity: qty, is_enabled: true }],
          },
        ],
      })
      const remote = normalizeRemote(updated) || {
        id: listing.externalId,
        title: body.title,
        description: body.description,
        price: Number(product.price),
      }
      return {
        externalId: remote.id || listing.externalId,
        syncedFields: remote,
        metadata: { ...(listing.metadata || {}), shopId: cred.accountId },
      }
    },

    async getListing(workspaceId, listing) {
      const cred = await requireCreds(workspaceId)
      if (!listing?.externalId) return null
      const raw = await etsyRequest(cred, 'GET', `/listings/${listing.externalId}`)
      return normalizeRemote(raw)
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

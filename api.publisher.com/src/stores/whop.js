/**
 * Whop store adapter. Uses the workspace's encrypted Account API key from
 * ChannelConnection (via 'store'). Never reads per-customer keys from env.
 *
 * Whop API: https://api.whop.com/api/v1/products
 * Auth: Authorization: Bearer <apiKey>
 */
import { catalogStore } from './catalogStore.js'
import { StoreError, notConnected } from './errors.js'

const BASE = 'https://api.whop.com/api/v1'
const LABEL = 'Whop'

/** Injectable for tests. */
let http = globalThis.fetch.bind(globalThis)

export function setWhopFetch(fn) {
  http = fn || globalThis.fetch.bind(globalThis)
}

function truncate(text, max) {
  if (!text) return ''
  return text.length <= max ? text : text.slice(0, max)
}

function toWhopBody(product) {
  const visibility = product.status === 'active' ? 'visible' : 'hidden'
  const body = {
    title: truncate(product.title, 80),
    description: truncate(product.description || '', 1500) || null,
    visibility,
  }
  return body
}

function normalizeRemote(raw) {
  if (!raw || typeof raw !== 'object') return null
  return {
    id: String(raw.id || ''),
    title: raw.title || '',
    description: raw.description || '',
    visibility: raw.visibility || '',
  }
}

async function parseJson(res) {
  try {
    return await res.json()
  } catch {
    return null
  }
}

async function whopRequest(apiKey, method, path, body) {
  const res = await http(`${BASE}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await parseJson(res)
  if (res.status === 401 || res.status === 403) {
    throw new StoreError('STORE_AUTH', 'Whop rejected this API key. Save a new key and try again.', {
      status: 401,
    })
  }
  if (res.status === 404) {
    throw new StoreError('NOT_FOUND', 'That Whop listing was not found. It may have been deleted on Whop.', {
      status: 404,
    })
  }
  if (!res.ok) {
    throw new StoreError('STORE_API', 'Whop could not complete this request. Try again in a moment.', {
      status: 502,
      httpStatus: res.status,
    })
  }
  return data
}

async function requireCreds(workspaceId) {
  const cred = await catalogStore().getCredential(workspaceId, 'whop')
  if (!cred?.apiKey) throw notConnected(LABEL)
  return cred
}

export function createWhopAdapter() {
  return {
    id: 'whop',
    label: LABEL,
    comingSoon: false,

    async connectStatus(workspaceId) {
      const conn = await catalogStore().getConnection(workspaceId, 'whop')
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
      const body = toWhopBody(product)
      if (cred.accountId) body.account_id = cred.accountId
      const created = await whopRequest(cred.apiKey, 'POST', '/products', body)
      const remote = normalizeRemote(created)
      if (!remote?.id) {
        throw new StoreError('STORE_API', 'Whop created a product but returned no id.', { status: 502 })
      }
      return {
        externalId: remote.id,
        syncedFields: remote,
        metadata: {},
      }
    },

    async updateListing(workspaceId, product, listing) {
      const cred = await requireCreds(workspaceId)
      if (!listing?.externalId) {
        throw new StoreError('VALIDATION', 'This product has no Whop listing id yet. Sync create first.', {
          status: 400,
        })
      }
      const body = toWhopBody(product)
      const updated = await whopRequest(cred.apiKey, 'PATCH', `/products/${listing.externalId}`, body)
      const remote = normalizeRemote(updated) || { ...body, id: listing.externalId }
      return {
        externalId: remote.id || listing.externalId,
        syncedFields: remote,
        metadata: listing.metadata || {},
      }
    },

    async getListing(workspaceId, listing) {
      const cred = await requireCreds(workspaceId)
      if (!listing?.externalId) return null
      const raw = await whopRequest(cred.apiKey, 'GET', `/products/${listing.externalId}`)
      return normalizeRemote(raw)
    },

    async detectDrift(workspaceId, listing) {
      const remote = await this.getListing(workspaceId, listing)
      if (!remote) return { drifted: false, remote: null, fields: [] }
      const expected = listing.syncedFields || {}
      const fields = []
      for (const key of ['title', 'description', 'visibility']) {
        const a = String(expected[key] ?? '')
        const b = String(remote[key] ?? '')
        if (a !== b) fields.push(key)
      }
      return { drifted: fields.length > 0, remote, fields }
    },
  }
}

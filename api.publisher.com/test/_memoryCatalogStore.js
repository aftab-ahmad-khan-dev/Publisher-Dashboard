// In-memory stand-in for src/stores/catalogStore.js (no database).
import { SYNC_LOCK_MS } from '../src/stores/catalogStore.js'

const tick = () => new Promise((resolve) => setImmediate(resolve))
const copy = (v) => (v ? structuredClone(v) : v)

export function createMemoryCatalogStore() {
  const state = {
    products: new Map(),
    listings: new Map(),
    credentials: new Map(),
  }
  let seq = 0
  const nextId = () => `prod_${++seq}`
  const listingKey = (ws, productId, store) => `${ws}:${productId}:${store}`
  const credKey = (ws, store) => `${ws}:${store}`

  return {
    state,

    async listProducts(workspaceId, { limit = 200 } = {}) {
      await tick()
      return [...state.products.values()]
        .filter((p) => p.workspaceId === workspaceId)
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
        .slice(0, limit)
        .map(copy)
    },

    async getProduct(workspaceId, id) {
      await tick()
      const row = state.products.get(String(id))
      if (!row || row.workspaceId !== workspaceId) return null
      return copy(row)
    },

    async createProduct(workspaceId, fields) {
      await tick()
      const now = new Date()
      const row = {
        ...fields,
        _id: nextId(),
        workspaceId,
        createdAt: now,
        updatedAt: now,
      }
      state.products.set(String(row._id), row)
      return copy(row)
    },

    async updateProduct(workspaceId, id, set) {
      await tick()
      const row = state.products.get(String(id))
      if (!row || row.workspaceId !== workspaceId) return null
      Object.assign(row, set, { updatedAt: new Date() })
      return copy(row)
    },

    async deleteProduct(workspaceId, id) {
      await tick()
      const row = state.products.get(String(id))
      if (!row || row.workspaceId !== workspaceId) return { deleted: false, listings: 0 }
      state.products.delete(String(id))
      let listings = 0
      for (const [k, l] of state.listings) {
        if (l.workspaceId === workspaceId && String(l.productId) === String(id)) {
          state.listings.delete(k)
          listings += 1
        }
      }
      return { deleted: true, listings }
    },

    async listListings(workspaceId, { productId } = {}) {
      await tick()
      return [...state.listings.values()]
        .filter((l) => l.workspaceId === workspaceId && (!productId || String(l.productId) === String(productId)))
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
        .map(copy)
    },

    async lockListing(workspaceId, productId, store, now = new Date()) {
      await tick()
      const key = listingKey(workspaceId, productId, store)
      const stale = new Date(now.getTime() - SYNC_LOCK_MS)
      let row = state.listings.get(key)
      if (row?.syncStartedAt && new Date(row.syncStartedAt) >= stale) return null
      if (!row) {
        row = {
          _id: `list_${++seq}`,
          workspaceId,
          productId,
          store,
          externalId: '',
          status: 'pending',
          lastSyncedAt: null,
          lastError: '',
          lastErrorCode: '',
          contentHash: '',
          syncedFields: null,
          metadata: {},
          syncStartedAt: now,
          createdAt: now,
          updatedAt: now,
        }
      } else {
        row.syncStartedAt = now
        row.updatedAt = now
      }
      state.listings.set(key, row)
      return copy(row)
    },

    async finishListing(workspaceId, productId, store, set) {
      await tick()
      const key = listingKey(workspaceId, productId, store)
      const row = state.listings.get(key)
      if (!row) return null
      Object.assign(row, set, { syncStartedAt: null, updatedAt: new Date() })
      return copy(row)
    },

    async getCredential(workspaceId, store) {
      await tick()
      const row = state.credentials.get(credKey(workspaceId, store))
      if (!row || row.status !== 'connected') return null
      return copy({
        apiKey: row.apiKey,
        appKey: row.appKey,
        accountId: row.accountId,
        accountLabel: row.accountLabel,
        metadata: row.metadata || {},
        connectedAt: row.connectedAt,
        ...(row.secrets || {}),
      })
    },

    async getConnection(workspaceId, store) {
      await tick()
      const row = state.credentials.get(credKey(workspaceId, store))
      if (!row || row.status !== 'connected') return null
      return copy({
        accountId: row.accountId,
        accountLabel: row.accountLabel,
        connectedAt: row.connectedAt,
        metadata: row.metadata || {},
      })
    },

    async saveCredential(workspaceId, store, { apiKey, accountId, accountLabel, secrets, metadata }) {
      await tick()
      const row = {
        apiKey,
        appKey: secrets?.appKey,
        secrets: secrets || { apiKey },
        accountId,
        accountLabel: accountLabel || '',
        metadata: metadata || {},
        status: 'connected',
        connectedAt: new Date(),
      }
      state.credentials.set(credKey(workspaceId, store), row)
      return { accountId, accountLabel: row.accountLabel }
    },

    async removeCredential(workspaceId, store) {
      await tick()
      const row = state.credentials.get(credKey(workspaceId, store))
      if (!row || row.status !== 'connected') return false
      row.status = 'disconnected'
      row.apiKey = ''
      return true
    },
  }
}

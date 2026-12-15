/**
 * Data access for the Marketplace catalog: products, store listings and store keys.
 * Every read and write takes the workspaceId, so one workspace can never see or change
 * another's records. Tests swap the implementation with setCatalogStore().
 *
 * Store keys live in ChannelConnection (via 'store'), encrypted with lib/tokenVault.js,
 * the same place connectors keep per-workspace secrets. Env never holds customer keys.
 */
import mongoose from 'mongoose'
import { Product } from '../models/Product.js'
import { StoreListing } from '../models/StoreListing.js'
import { ChannelConnection } from '../models/ChannelConnection.js'
import { encrypt, decrypt } from '../lib/tokenVault.js'

/** A sync lock older than this is treated as abandoned (crashed request). */
export const SYNC_LOCK_MS = 120_000

const validId = (id) => mongoose.isValidObjectId(id)

const mongoStore = {
  async listProducts(workspaceId, { limit = 200 } = {}) {
    return Product.find({ workspaceId }).sort({ updatedAt: -1, _id: -1 }).limit(limit).lean()
  },

  async getProduct(workspaceId, id) {
    if (!validId(id)) return null
    return Product.findOne({ _id: id, workspaceId }).lean()
  },

  async createProduct(workspaceId, fields) {
    const row = await Product.create({ ...fields, workspaceId })
    return row.toObject()
  },

  async updateProduct(workspaceId, id, set) {
    if (!validId(id)) return null
    return Product.findOneAndUpdate({ _id: id, workspaceId }, { $set: set }, { new: true }).lean()
  },

  /** Deletes the product and its listing records here. Live store listings are not touched. */
  async deleteProduct(workspaceId, id) {
    if (!validId(id)) return { deleted: false, listings: 0 }
    const out = await Product.deleteOne({ _id: id, workspaceId })
    if (!out.deletedCount) return { deleted: false, listings: 0 }
    const removed = await StoreListing.deleteMany({ workspaceId, productId: id })
    return { deleted: true, listings: removed.deletedCount || 0 }
  },

  async listListings(workspaceId, { productId } = {}) {
    const filter = { workspaceId }
    if (productId) filter.productId = productId
    return StoreListing.find(filter).sort({ createdAt: 1 }).lean()
  },

  /**
   * Take the sync lock for (product, store), creating the listing row if needed.
   * Returns the row, or null when another sync holds a fresh lock.
   */
  async lockListing(workspaceId, productId, store, now = new Date()) {
    const stale = new Date(now.getTime() - SYNC_LOCK_MS)
    try {
      return await StoreListing.findOneAndUpdate(
        {
          workspaceId,
          productId,
          store,
          $or: [{ syncStartedAt: null }, { syncStartedAt: { $lt: stale } }],
        },
        { $set: { syncStartedAt: now } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      ).lean()
    } catch (err) {
      if (err?.code === 11000) return null
      throw err
    }
  },

  /** Write the sync result and release the lock. */
  async finishListing(workspaceId, productId, store, set) {
    return StoreListing.findOneAndUpdate(
      { workspaceId, productId, store },
      { $set: { ...set, syncStartedAt: null } },
      { new: true },
    ).lean()
  },

  /**
   * Decrypted credentials, or null when the store is not connected.
   * secretData may be a plain apiKey (legacy) or JSON { apiKey, appKey, ... }.
   * Non-secret store settings live on metadata (taxonomy, eBay policies, ...).
   */
  async getCredential(workspaceId, store) {
    const row = await ChannelConnection.findOne({ workspaceId, provider: store, via: 'store', status: 'connected' })
      .select('+secretData')
      .lean()
    if (!row || !row.secretData) return null
    const raw = decrypt(row.secretData)
    let secrets = { apiKey: raw }
    if (typeof raw === 'string' && raw.startsWith('{')) {
      try {
        const parsed = JSON.parse(raw)
        if (parsed && typeof parsed === 'object') secrets = { apiKey: '', ...parsed }
      } catch {
        /* keep plain apiKey */
      }
    }
    return {
      ...secrets,
      apiKey: secrets.apiKey || '',
      accountId: row.externalAccountId,
      accountLabel: row.displayName || '',
      metadata: row.metadata && typeof row.metadata === 'object' ? row.metadata : {},
      connectedAt: row.connectedAt || null,
    }
  },

  /** Account details only (no secret), for status display. */
  async getConnection(workspaceId, store) {
    const row = await ChannelConnection.findOne({ workspaceId, provider: store, via: 'store', status: 'connected' }).lean()
    if (!row) return null
    return {
      accountId: row.externalAccountId,
      accountLabel: row.displayName || '',
      connectedAt: row.connectedAt || null,
      metadata: row.metadata && typeof row.metadata === 'object' ? row.metadata : {},
    }
  },

  async saveCredential(workspaceId, store, { apiKey, accountId, accountLabel, secrets, metadata }) {
    const blob = secrets && typeof secrets === 'object' ? { apiKey, ...secrets } : { apiKey }
    await ChannelConnection.findOneAndUpdate(
      { workspaceId, provider: store, via: 'store' },
      {
        $set: {
          externalAccountId: accountId,
          displayName: accountLabel || '',
          status: 'connected',
          secretData: encrypt(JSON.stringify(blob)),
          metadata: metadata && typeof metadata === 'object' ? metadata : {},
          connectedAt: new Date(),
          disconnectedAt: null,
        },
      },
      { upsert: true, new: true },
    )
    return { accountId, accountLabel: accountLabel || '' }
  },

  async removeCredential(workspaceId, store) {
    const out = await ChannelConnection.updateOne(
      { workspaceId, provider: store, via: 'store', status: 'connected' },
      { $set: { status: 'disconnected', secretData: '', disconnectedAt: new Date() } },
    )
    return Boolean(out.modifiedCount)
  },
}

let active = mongoStore

export function catalogStore() {
  return active
}

/** Tests only: swap in another store. Call with no argument to restore Mongo. */
export function setCatalogStore(store) {
  active = store || mongoStore
}

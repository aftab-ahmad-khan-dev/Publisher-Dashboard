import mongoose from 'mongoose'

/**
 * A product's listing on one store (Whop, Etsy, ...). One row per (workspace, product, store).
 *
 * contentHash   hash of the product fields at the last successful sync. When the product's
 *               current hash differs, the listing is out of date (edited here, not pushed).
 * syncedFields  the normalized fields we last pushed. GET /api/marketplace/drift compares
 *               the live store listing with these to find edits made on the store itself.
 * metadata      store ids that are not secrets (for Whop: the variant id that holds the price).
 */
const storeListingSchema = new mongoose.Schema(
  {
    workspaceId: { type: String, required: true, index: true },
    productId: { type: mongoose.Schema.Types.ObjectId, required: true },
    store: { type: String, required: true },
    externalId: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'synced', 'error'],
      default: 'pending',
    },
    lastSyncedAt: { type: Date, default: null },
    lastError: { type: String, default: '' },
    lastErrorCode: { type: String, default: '' },
    contentHash: { type: String, default: '' },
    syncedFields: { type: mongoose.Schema.Types.Mixed, default: null },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    /** Set while a sync runs so two syncs cannot both create a listing. */
    syncStartedAt: { type: Date, default: null },
  },
  { timestamps: true },
)

storeListingSchema.index({ workspaceId: 1, productId: 1, store: 1 }, { unique: true })

export const StoreListing = mongoose.model('StoreListing', storeListingSchema)

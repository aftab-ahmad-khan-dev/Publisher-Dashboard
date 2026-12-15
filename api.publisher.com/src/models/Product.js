import mongoose from 'mongoose'

/**
 * One catalog product for one workspace (Marketplace page). The single source of truth
 * that store listings (StoreListing) are synced from. Validation lives in
 * src/stores/products.js so routes and tests share it.
 */
const productSchema = new mongoose.Schema(
  {
    workspaceId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    /** Major units (19.99), not cents. */
    price: { type: Number, required: true, min: 0 },
    /** ISO 4217, upper case. */
    currency: { type: String, default: 'USD' },
    images: { type: [String], default: [] },
    tags: { type: [String], default: [] },
    status: { type: String, enum: ['draft', 'active', 'archived'], default: 'draft' },
    /** Merchant SKU (Shopify, Woo, eBay inventory). */
    sku: { type: String, default: '' },
    /** Sellable units; adapters map to store inventory. */
    quantity: { type: Number, default: 1, min: 0 },
    /** Package weight in grams (0 = unset). */
    weightGrams: { type: Number, default: 0, min: 0 },
    /** Package size in centimetres (0 = unset). */
    lengthCm: { type: Number, default: 0, min: 0 },
    widthCm: { type: Number, default: 0, min: 0 },
    heightCm: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
)

productSchema.index({ workspaceId: 1, updatedAt: -1 })

export const Product = mongoose.model('Product', productSchema)

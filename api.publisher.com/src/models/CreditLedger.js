import mongoose from 'mongoose'

/**
 * Append-only AI credit ledger. Entries are never updated or deleted.
 * A reserve entry starts a job; exactly one settle or refund entry closes it
 * (enforced by the unique `finalOf` index, which holds the reservation id).
 */
const creditLedgerSchema = new mongoose.Schema(
  {
    workspaceId: { type: String, required: true, index: true },
    type: { type: String, enum: ['reserve', 'settle', 'refund', 'grant', 'topup'], required: true },
    action: { type: String, default: '' },
    credits: { type: Number, required: true },
    refId: { type: String, default: '' },
    channel: { type: String, default: '' },
    status: { type: String, default: '' },
    finalOf: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)

creditLedgerSchema.index({ workspaceId: 1, createdAt: -1 })
creditLedgerSchema.index({ finalOf: 1 }, { unique: true, sparse: true })

export const CreditLedger = mongoose.model('CreditLedger', creditLedgerSchema)

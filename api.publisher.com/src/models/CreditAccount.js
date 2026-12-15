import mongoose from 'mongoose'

/**
 * One AI credit account per workspace. Balance = monthlyAllowance + topupBalance - used - reserved.
 * Changed only through lib/credits.js, with conditional atomic updates (no overdraft).
 */
const creditAccountSchema = new mongoose.Schema(
  {
    workspaceId: { type: String, required: true, unique: true, index: true },
    plan: { type: String, default: 'none' },
    periodStart: { type: Date, required: true },
    periodEnd: { type: Date, required: true },
    monthlyAllowance: { type: Number, default: 0 },
    used: { type: Number, default: 0 },
    reserved: { type: Number, default: 0 },
    topupBalance: { type: Number, default: 0 },
    // Top-ups are valid 12 months. Field only for now; no purchase flow yet.
    topupExpiresAt: { type: Date, default: null },
  },
  { timestamps: true },
)

export const CreditAccount = mongoose.model('CreditAccount', creditAccountSchema)

import mongoose from 'mongoose'

/**
 * One connected social account for one workspace (see src/connectors/).
 * Zernio connections store ids only: Zernio holds the platform tokens.
 * `secretData` is for adapters that must keep a secret; it is always written
 * through lib/tokenVault.js (enc:v1 prefix) and never selected by default.
 */
const channelConnectionSchema = new mongoose.Schema(
  {
    workspaceId: { type: String, required: true, index: true },
    /** Channel id from the connectors registry, e.g. tiktok, x, linkedin. */
    provider: { type: String, required: true },
    /** Which adapter owns it: zernio | native | store (marketplace keys, src/stores/). */
    via: { type: String, required: true, enum: ['zernio', 'native', 'store'] },
    status: {
      type: String,
      enum: ['connected', 'needs_reconnect', 'disconnected'],
      default: 'connected',
    },
    displayName: { type: String, default: '' },
    externalAccountId: { type: String, required: true },
    externalProfileId: { type: String, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    secretData: { type: String, default: '', select: false },
    connectedAt: { type: Date, default: null },
    disconnectedAt: { type: Date, default: null },
  },
  { timestamps: true },
)

channelConnectionSchema.index(
  { workspaceId: 1, provider: 1, externalAccountId: 1 },
  { unique: true },
)
channelConnectionSchema.index({ externalAccountId: 1, via: 1 })

export const ChannelConnection = mongoose.model('ChannelConnection', channelConnectionSchema)

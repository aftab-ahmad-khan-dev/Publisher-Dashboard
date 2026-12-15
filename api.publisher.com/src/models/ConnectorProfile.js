import mongoose from 'mongoose'

/** Maps a workspace to its profile at an aggregator (one Zernio profile per workspace). */
const connectorProfileSchema = new mongoose.Schema(
  {
    workspaceId: { type: String, required: true },
    provider: { type: String, required: true, enum: ['zernio'] },
    externalProfileId: { type: String, required: true, index: true },
  },
  { timestamps: true },
)

connectorProfileSchema.index({ workspaceId: 1, provider: 1 }, { unique: true })

export const ConnectorProfile = mongoose.model('ConnectorProfile', connectorProfileSchema)

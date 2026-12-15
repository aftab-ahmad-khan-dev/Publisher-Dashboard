import mongoose from 'mongoose'

/** One AI-generated post idea. Nothing publishes until POST /api/ai/ideas/:id/approve. */
const aiIdeaSchema = new mongoose.Schema(
  {
    workspaceId: { type: String, required: true, index: true },
    batchId: { type: String, default: '' },
    topic: { type: String, default: '' },
    productRef: { type: String, default: '' },
    tone: { type: String, default: '' },
    angle: { type: String, default: '' },
    channels: [String],
    copy: mongoose.Schema.Types.Mixed,
    tags: [String],
    status: {
      type: String,
      enum: ['draft', 'approved', 'rejected', 'scheduled'],
      default: 'draft',
      index: true,
    },
    // Credits charged for the whole generation call (one post pack), shared by its ideas.
    creditsCharged: { type: Number, default: 0 },
    model: { type: String, default: '' },
    lockedAt: { type: Date, default: null },
    result: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true },
)

aiIdeaSchema.index({ workspaceId: 1, createdAt: -1 })

export const AiIdea = mongoose.model('AiIdea', aiIdeaSchema)

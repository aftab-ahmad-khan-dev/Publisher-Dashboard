import mongoose from 'mongoose'

/** Admin audit trail: who changed what and when. Never stores setting values. */
const auditLogSchema = new mongoose.Schema(
  {
    actor: { type: String, default: '' },
    action: { type: String, required: true },
    target: { type: String, default: '' },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)

auditLogSchema.index({ createdAt: -1 })

export const AuditLog = mongoose.model('AuditLog', auditLogSchema)

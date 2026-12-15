import mongoose from 'mongoose'

/**
 * Processed webhook event ids, so a retried or replayed delivery is handled once.
 * Zernio retries for about 51 hours, so 14 days of history is plenty.
 */
const webhookEventSchema = new mongoose.Schema({
  provider: { type: String, required: true },
  eventId: { type: String, required: true },
  type: { type: String, default: '' },
  receivedAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 14 },
})

webhookEventSchema.index({ provider: 1, eventId: 1 }, { unique: true })

export const WebhookEvent = mongoose.model('WebhookEvent', webhookEventSchema)

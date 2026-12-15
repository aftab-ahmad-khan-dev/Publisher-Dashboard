import { ChannelConnection } from '../models/ChannelConnection.js'
import { ConnectorProfile } from '../models/ConnectorProfile.js'
import { WebhookEvent } from '../models/WebhookEvent.js'
import { encrypt } from '../lib/tokenVault.js'

/**
 * Data access for connectors. Every read and write that belongs to a tenant takes
 * the workspaceId, so one workspace can never read or change another's records.
 * Tests swap the implementation with setConnectorStore().
 */
export const ACTIVE_STATUSES = ['connected', 'needs_reconnect']

const mongoStore = {
  async getProfile(workspaceId, provider) {
    return ConnectorProfile.findOne({ workspaceId, provider }).lean()
  },

  async saveProfile(workspaceId, provider, externalProfileId) {
    return ConnectorProfile.findOneAndUpdate(
      { workspaceId, provider },
      { $set: { externalProfileId } },
      { upsert: true, new: true },
    ).lean()
  },

  async findProfileByExternalId(provider, externalProfileId) {
    return ConnectorProfile.findOne({ provider, externalProfileId }).lean()
  },

  async listConnections(workspaceId, filter = {}) {
    return ChannelConnection.find({ ...filter, workspaceId }).sort({ createdAt: 1 }).lean()
  },

  async countActive(workspaceId, via) {
    return ChannelConnection.countDocuments({ workspaceId, via, status: { $in: ACTIVE_STATUSES } })
  },

  /** Upsert by (workspaceId, provider, externalAccountId). `secret` is encrypted before write. */
  async upsertConnection(workspaceId, provider, externalAccountId, patch = {}) {
    const { secret, ...rest } = patch
    const set = { ...rest }
    if (typeof secret === 'string' && secret) set.secretData = encrypt(secret)
    return ChannelConnection.findOneAndUpdate(
      { workspaceId, provider, externalAccountId },
      { $set: set },
      { upsert: true, new: true },
    ).lean()
  },

  async updateConnection(workspaceId, externalAccountId, patch) {
    return ChannelConnection.findOneAndUpdate(
      { workspaceId, externalAccountId },
      { $set: patch },
      { new: true },
    ).lean()
  },

  /** Returns false when this event id was already recorded (duplicate delivery). */
  async recordEvent(provider, eventId, type = '') {
    try {
      await WebhookEvent.create({ provider, eventId, type })
      return true
    } catch (err) {
      if (err?.code === 11000) return false
      throw err
    }
  },

  async forgetEvent(provider, eventId) {
    await WebhookEvent.deleteOne({ provider, eventId })
  },
}

let current = mongoStore

export function connectorStore() {
  return current
}

/** Replace the store (tests). Pass nothing to restore the Mongo store. */
export function setConnectorStore(store) {
  current = store || mongoStore
}

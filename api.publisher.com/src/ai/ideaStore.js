/**
 * Data access for AI ideas. Every read and write takes the workspaceId, so a workspace
 * can never see or change another's ideas. Tests swap it with setIdeaStore().
 */
import mongoose from 'mongoose'
import { AiIdea } from '../models/AiIdea.js'
import { PublishedPost } from '../models/PublishedPost.js'
import { ScheduledPost } from '../models/ScheduledPost.js'

const LOCK_MS = 60_000
const validId = (id) => mongoose.isValidObjectId(id)

const mongoStore = {
  async insertIdeas(docs) {
    const rows = await AiIdea.insertMany(docs)
    return rows.map((r) => r.toObject())
  },

  async listIdeas(workspaceId, { status, limit = 100 } = {}) {
    const filter = { workspaceId }
    if (status) filter.status = status
    return AiIdea.find(filter).sort({ createdAt: -1, _id: -1 }).limit(limit).lean()
  },

  async getIdea(workspaceId, id) {
    if (!validId(id)) return null
    return AiIdea.findOne({ _id: id, workspaceId }).lean()
  },

  /** Update an idea only while it is a draft and not mid-approval. Returns null otherwise. */
  async updateDraftIdea(workspaceId, id, set) {
    if (!validId(id)) return null
    const stale = new Date(Date.now() - LOCK_MS)
    return AiIdea.findOneAndUpdate(
      { _id: id, workspaceId, status: 'draft', $or: [{ lockedAt: null }, { lockedAt: { $lt: stale } }] },
      { $set: set },
      { new: true },
    ).lean()
  },

  /** Take the approval lock so two approve calls cannot both create posts. */
  async lockDraftIdea(workspaceId, id) {
    if (!validId(id)) return null
    const stale = new Date(Date.now() - LOCK_MS)
    return AiIdea.findOneAndUpdate(
      {
        _id: id,
        workspaceId,
        status: 'draft',
        $or: [{ lockedAt: null }, { lockedAt: { $lt: stale } }],
      },
      { $set: { lockedAt: new Date() } },
      { new: true },
    ).lean()
  },

  async finishIdea(workspaceId, id, set) {
    return AiIdea.findOneAndUpdate({ _id: id, workspaceId }, { $set: { ...set, lockedAt: null } }, { new: true }).lean()
  },

  async unlockIdea(workspaceId, id) {
    await AiIdea.updateOne({ _id: id, workspaceId }, { $set: { lockedAt: null } })
  },

  async postTotals(workspaceId, since) {
    const [postsPublished, postsScheduled] = await Promise.all([
      PublishedPost.countDocuments({ workspaceId, publishedAt: { $gte: since } }),
      ScheduledPost.countDocuments({ workspaceId, createdAt: { $gte: since } }),
    ])
    return { postsPublished, postsScheduled }
  },
}

let active = mongoStore

export function ideaStore() {
  return active
}

/** Tests only: swap in another store. Call with no argument to restore Mongo. */
export function setIdeaStore(store) {
  active = store || mongoStore
}

/**
 * Data access for AI credits. Every call is scoped by workspaceId. The race-safety rules
 * live here as conditional findOneAndUpdate filters, so two concurrent reserves can never
 * take the same credits. Tests swap the implementation with setCreditStore().
 */
import { CreditAccount } from '../models/CreditAccount.js'
import { CreditLedger } from '../models/CreditLedger.js'

/** Mongo form of credits.canReserve(): period still open and enough free credits. */
function reserveFilter(workspaceId, credits, now) {
  return {
    workspaceId,
    periodEnd: { $gt: now },
    $expr: {
      $gte: [
        {
          $subtract: [
            { $add: ['$monthlyAllowance', '$topupBalance'] },
            { $add: ['$used', '$reserved'] },
          ],
        },
        credits,
      ],
    },
  }
}

const mongoStore = {
  async getAccount(workspaceId) {
    return CreditAccount.findOne({ workspaceId }).lean()
  },

  /** Create the account once; a concurrent creator gets the existing row. */
  async createAccount(doc) {
    try {
      return await CreditAccount.findOneAndUpdate(
        { workspaceId: doc.workspaceId },
        { $setOnInsert: doc },
        { upsert: true, new: true },
      ).lean()
    } catch (err) {
      if (err?.code === 11000) return CreditAccount.findOne({ workspaceId: doc.workspaceId }).lean()
      throw err
    }
  },

  /** Move to the next period only if nobody else already did (matched on the old periodEnd). */
  async rollPeriod(workspaceId, oldPeriodEnd, next) {
    return CreditAccount.findOneAndUpdate(
      { workspaceId, periodEnd: oldPeriodEnd },
      { $set: next },
      { new: true },
    ).lean()
  },

  async setAllowance(workspaceId, plan, monthlyAllowance) {
    return CreditAccount.findOneAndUpdate(
      { workspaceId },
      { $set: { plan, monthlyAllowance } },
      { new: true },
    ).lean()
  },

  /** Atomic reserve. Returns the updated account, or null when it would overdraft. */
  async tryReserve(workspaceId, credits, now) {
    return CreditAccount.findOneAndUpdate(
      reserveFilter(workspaceId, credits, now),
      { $inc: { reserved: credits } },
      { new: true },
    ).lean()
  },

  async adjust(workspaceId, inc) {
    return CreditAccount.findOneAndUpdate({ workspaceId }, { $inc: inc }, { new: true }).lean()
  },

  async appendLedger(entry) {
    return (await CreditLedger.create(entry)).toObject()
  },

  /** Append a settle or refund entry. Returns false if the reservation is already closed. */
  async appendFinal(entry) {
    try {
      await CreditLedger.create(entry)
      return true
    } catch (err) {
      if (err?.code === 11000) return false
      throw err
    }
  },

  async listLedger(workspaceId, { since, types, limit = 50 } = {}) {
    const filter = { workspaceId }
    if (since) filter.createdAt = { $gte: since }
    if (types?.length) filter.type = { $in: types }
    return CreditLedger.find(filter).sort({ createdAt: -1, _id: -1 }).limit(limit).lean()
  },

  /** Settled credits per action since a date: [{ action, count, credits }]. */
  async summarizeByAction(workspaceId, since) {
    const rows = await CreditLedger.aggregate([
      { $match: { workspaceId, type: 'settle', createdAt: { $gte: since } } },
      { $group: { _id: '$action', count: { $sum: 1 }, credits: { $sum: '$credits' } } },
      { $sort: { credits: -1 } },
    ])
    return rows.map((r) => ({ action: r._id, count: r.count, credits: r.credits }))
  },

  /** Admin overview: recent credit accounts (no secrets). */
  async listAccounts({ limit = 50 } = {}) {
    const n = Math.min(Math.max(Number(limit) || 50, 1), 200)
    return CreditAccount.find({})
      .sort({ updatedAt: -1 })
      .limit(n)
      .select('workspaceId plan monthlyAllowance used reserved topupBalance periodStart periodEnd updatedAt')
      .lean()
  },
}

let active = mongoStore

export function creditStore() {
  return active
}

/** Tests only: swap in another store. Call with no argument to restore Mongo. */
export function setCreditStore(store) {
  active = store || mongoStore
}

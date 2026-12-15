// In-memory stand-ins for src/lib/creditStore.js and src/ai/ideaStore.js (no database).
// Each operation yields to the event loop first, so concurrent callers interleave the way
// they would against Mongo, then applies its condition and update in one synchronous step,
// the same guarantee a conditional findOneAndUpdate gives. Not a test file itself.
import crypto from 'node:crypto'
import { canReserve } from '../src/lib/credits.js'

const tick = () => new Promise((resolve) => setImmediate(resolve))
const copy = (v) => (v ? structuredClone(v) : v)

export function createMemoryCreditStore() {
  const state = { accounts: new Map(), ledger: [], finals: new Set() }
  let seq = 0
  return {
    state,
    async getAccount(ws) {
      await tick()
      return copy(state.accounts.get(ws)) || null
    },
    async createAccount(doc) {
      await tick()
      if (!state.accounts.has(doc.workspaceId)) state.accounts.set(doc.workspaceId, { ...doc })
      return copy(state.accounts.get(doc.workspaceId))
    },
    async rollPeriod(ws, oldEnd, next) {
      await tick()
      const acc = state.accounts.get(ws)
      if (!acc || new Date(acc.periodEnd).getTime() !== new Date(oldEnd).getTime()) return null
      Object.assign(acc, next)
      return copy(acc)
    },
    async setAllowance(ws, plan, monthlyAllowance) {
      await tick()
      const acc = state.accounts.get(ws)
      Object.assign(acc, { plan, monthlyAllowance })
      return copy(acc)
    },
    async tryReserve(ws, credits, now) {
      await tick()
      const acc = state.accounts.get(ws)
      if (!canReserve(acc, credits, now)) return null
      acc.reserved += credits
      return copy(acc)
    },
    async adjust(ws, inc) {
      await tick()
      const acc = state.accounts.get(ws)
      for (const [k, v] of Object.entries(inc)) acc[k] = (acc[k] || 0) + v
      return copy(acc)
    },
    async appendLedger(entry) {
      await tick()
      const row = { ...entry, _id: ++seq, createdAt: new Date() }
      state.ledger.push(row)
      return copy(row)
    },
    async appendFinal(entry) {
      await tick()
      if (state.finals.has(entry.finalOf)) return false
      state.finals.add(entry.finalOf)
      state.ledger.push({ ...entry, _id: ++seq, createdAt: new Date() })
      return true
    },
    async listLedger(ws, { since, types, limit = 50 } = {}) {
      return state.ledger
        .filter((r) => r.workspaceId === ws && (!since || r.createdAt >= since) && (!types || types.includes(r.type)))
        .sort((a, b) => b._id - a._id)
        .slice(0, limit)
        .map(copy)
    },
    async summarizeByAction(ws, since) {
      const by = new Map()
      for (const r of state.ledger) {
        if (r.workspaceId !== ws || r.type !== 'settle' || r.createdAt < since) continue
        const row = by.get(r.action) || { action: r.action, count: 0, credits: 0 }
        row.count += 1
        row.credits += r.credits
        by.set(r.action, row)
      }
      return [...by.values()]
    },
  }
}

export function createMemoryIdeaStore() {
  const state = { ideas: [], totals: { postsPublished: 0, postsScheduled: 0 } }
  const find = (ws, id) => state.ideas.find((i) => i.workspaceId === ws && String(i._id) === String(id))
  const unlocked = (i) => !i.lockedAt
  return {
    state,
    async insertIdeas(docs) {
      const rows = docs.map((d, n) => ({
        lockedAt: null,
        result: null,
        ...d,
        _id: crypto.randomBytes(12).toString('hex'),
        createdAt: new Date(Date.now() + n),
      }))
      state.ideas.push(...rows)
      return rows.map(copy)
    },
    async listIdeas(ws, { status, limit = 100 } = {}) {
      return state.ideas
        .filter((i) => i.workspaceId === ws && (!status || i.status === status))
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, limit)
        .map(copy)
    },
    async getIdea(ws, id) {
      return copy(find(ws, id)) || null
    },
    async updateDraftIdea(ws, id, set) {
      await tick()
      const i = find(ws, id)
      if (!i || i.status !== 'draft' || !unlocked(i)) return null
      Object.assign(i, set)
      return copy(i)
    },
    async lockDraftIdea(ws, id) {
      await tick()
      const i = find(ws, id)
      if (!i || i.status !== 'draft' || !unlocked(i)) return null
      i.lockedAt = new Date()
      return copy(i)
    },
    async finishIdea(ws, id, set) {
      const i = find(ws, id)
      Object.assign(i, set, { lockedAt: null })
      return copy(i)
    },
    async unlockIdea(ws, id) {
      const i = find(ws, id)
      if (i) i.lockedAt = null
    },
    async postTotals() {
      return { ...state.totals }
    },
  }
}

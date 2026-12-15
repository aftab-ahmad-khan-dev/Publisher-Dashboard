/**
 * AI credits: lazy monthly periods, reserve then settle, refund on failure.
 * Only AI actions spend credits. Publishing and the scheduler never call this module,
 * so a workspace at zero credits keeps publishing its scheduled posts.
 */
import crypto from 'node:crypto'
import { aiCreditAllowance } from './plans.js'
import { creditStore } from './creditStore.js'

/** Credits per action (handoff section 10). One credit is about one cent of real cost. */
export const AI_CREDIT_COSTS = {
  postPack: 2,
  image: 6,
  templateVideo: 3,
  aiVideo: 100,
  trendScan: 1,
  xPost: 2,
  xPostWithLink: 25,
}

/** Subset served to the web app by GET /api/ai/credits. */
export const PUBLIC_COST_KEYS = ['postPack', 'image', 'templateVideo', 'aiVideo', 'trendScan']

export class CreditsError extends Error {
  constructor(code, message, status) {
    super(message)
    this.code = code
    this.status = status
  }
}

/** Add whole calendar months in UTC, clamping the day (31 Jan + 1 month = 28/29 Feb). */
export function addMonths(date, months = 1) {
  const d = new Date(date)
  const day = d.getUTCDate()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + months)
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
  d.setUTCDate(Math.min(day, last))
  return d
}

export function available(acc) {
  if (!acc) return 0
  return (acc.monthlyAllowance || 0) + (acc.topupBalance || 0) - (acc.used || 0) - (acc.reserved || 0)
}

/** Pure form of the reserve rule; creditStore applies the same rule atomically. */
export function canReserve(acc, credits, now = new Date()) {
  return Boolean(acc) && new Date(acc.periodEnd) > now && available(acc) >= credits
}

/** Next period values after `acc` has ended. Overflow past the allowance came out of top-ups. */
export function nextPeriod(acc, allowance, now = new Date()) {
  let start = new Date(acc.periodEnd)
  let end = addMonths(start)
  while (end <= now) {
    start = end
    end = addMonths(start)
  }
  const overflow = Math.max(0, (acc.used || 0) - (acc.monthlyAllowance || 0))
  let topupBalance = Math.max(0, (acc.topupBalance || 0) - overflow)
  if (acc.topupExpiresAt && new Date(acc.topupExpiresAt) <= now) topupBalance = 0
  return { periodStart: start, periodEnd: end, used: 0, monthlyAllowance: allowance, topupBalance }
}

/** Load the account, creating it or rolling it into the current period as needed. */
export async function ensureAccount(workspaceId, plan, now = new Date()) {
  const store = creditStore()
  const allowance = aiCreditAllowance(plan)
  let acc = await store.getAccount(workspaceId)
  if (!acc) {
    acc = await store.createAccount({
      workspaceId,
      plan,
      periodStart: now,
      periodEnd: addMonths(now),
      monthlyAllowance: allowance,
      used: 0,
      reserved: 0,
      topupBalance: 0,
      topupExpiresAt: null,
    })
  }
  if (new Date(acc.periodEnd) <= now) {
    const rolled = await store.rollPeriod(workspaceId, acc.periodEnd, {
      plan,
      ...nextPeriod(acc, allowance, now),
    })
    acc = rolled || (await store.getAccount(workspaceId))
  }
  if (acc.monthlyAllowance !== allowance || acc.plan !== plan) {
    acc = await store.setAllowance(workspaceId, plan, allowance)
  }
  return acc
}

/**
 * Reserve credits for one AI job. Throws CreditsError CREDITS_EXHAUSTED (402) when the
 * workspace cannot cover it. Returns the reservation to pass to settle() or refund().
 */
export async function reserve(workspaceId, plan, action, credits, { channel = '' } = {}) {
  if (!workspaceId) throw new CreditsError('WORKSPACE_REQUIRED', 'Workspace is required.', 401)
  if (!Number.isInteger(credits) || credits <= 0) throw new Error('credits must be a positive integer')
  const store = creditStore()
  const now = new Date()
  await ensureAccount(workspaceId, plan, now)
  let acc = await store.tryReserve(workspaceId, credits, now)
  if (!acc) {
    // The period may have ended between ensureAccount and the reserve: roll and try once more.
    await ensureAccount(workspaceId, plan, new Date())
    acc = await store.tryReserve(workspaceId, credits, new Date())
  }
  if (!acc) {
    throw new CreditsError(
      'CREDITS_EXHAUSTED',
      'Not enough AI credits left this period. Scheduled posts keep publishing. Top up or wait for the monthly reset.',
      402,
    )
  }
  const reservation = { id: crypto.randomUUID(), workspaceId, action, credits, channel }
  try {
    await store.appendLedger({
      workspaceId,
      type: 'reserve',
      action,
      credits,
      refId: reservation.id,
      channel,
      status: 'reserved',
    })
  } catch (err) {
    await store.adjust(workspaceId, { reserved: -credits })
    throw err
  }
  return reservation
}

async function close(reservation, type, credits) {
  const store = creditStore()
  const first = await store.appendFinal({
    workspaceId: reservation.workspaceId,
    type,
    action: reservation.action,
    credits,
    refId: reservation.id,
    channel: reservation.channel || '',
    status: type === 'settle' ? 'settled' : 'refunded',
    finalOf: reservation.id,
  })
  if (!first) return false
  const inc = { reserved: -reservation.credits }
  if (type === 'settle') inc.used = credits
  await store.adjust(reservation.workspaceId, inc)
  return true
}

/** Charge a reservation. Idempotent: a second settle or refund of the same id is a no-op. */
export function settle(reservation, credits = reservation.credits) {
  return close(reservation, 'settle', Math.min(Math.max(0, credits), reservation.credits))
}

/** Return a reservation's credits (job failed). Idempotent like settle(). */
export function refund(reservation) {
  return close(reservation, 'refund', reservation.credits)
}

/** Alert level for the meter: '100' when nothing is left, '80' from 80 percent spent. */
export function alertLevel(acc) {
  const total = (acc.monthlyAllowance || 0) + (acc.topupBalance || 0)
  const spent = (acc.used || 0) + (acc.reserved || 0)
  if (total <= 0 || spent >= total) return '100'
  if (spent / total >= 0.8) return '80'
  return 'none'
}

/** Payload pieces for GET /api/ai/credits. */
export async function balance(workspaceId, plan) {
  const acc = await ensureAccount(workspaceId, plan)
  return {
    plan,
    monthlyAllowance: acc.monthlyAllowance,
    used: acc.used,
    reserved: acc.reserved,
    topupBalance: acc.topupBalance,
    balance: Math.max(0, available(acc)),
    periodStart: new Date(acc.periodStart).toISOString(),
    periodEnd: new Date(acc.periodEnd).toISOString(),
    alert: alertLevel(acc),
    costs: Object.fromEntries(PUBLIC_COST_KEYS.map((k) => [k, AI_CREDIT_COSTS[k]])),
  }
}

/** Ledger based usage for GET /api/ai/usage. */
export async function usage(workspaceId, plan, days = 30) {
  const store = creditStore()
  const acc = await ensureAccount(workspaceId, plan)
  const since = new Date(Date.now() - days * 86_400_000)
  const [byAction, recentRows] = await Promise.all([
    store.summarizeByAction(workspaceId, since),
    store.listLedger(workspaceId, { since, types: ['settle', 'refund', 'grant', 'topup'], limit: 50 }),
  ])
  return {
    periodStart: new Date(acc.periodStart).toISOString(),
    periodEnd: new Date(acc.periodEnd).toISOString(),
    used: acc.used,
    allowance: acc.monthlyAllowance,
    byAction,
    recent: recentRows.map((r) => ({
      at: new Date(r.createdAt).toISOString(),
      action: r.action,
      channel: r.channel || '',
      credits: r.credits,
      status: r.status,
    })),
    since,
  }
}

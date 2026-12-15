// AI credit ledger: reserve, settle, refund, no overdraft under concurrency, period roll.
// Uses the in-memory credit store; no database.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { setCreditStore } from '../src/lib/creditStore.js'
import {
  addMonths,
  alertLevel,
  balance,
  ensureAccount,
  refund,
  reserve,
  settle,
  CreditsError,
} from '../src/lib/credits.js'
import { createMemoryCreditStore } from './_memoryAiStores.js'

let store

beforeEach(() => {
  store = createMemoryCreditStore()
  setCreditStore(store)
})

afterEach(() => setCreditStore())

const acc = (ws) => store.state.accounts.get(ws)
const ledger = (ws, type) => store.state.ledger.filter((r) => r.workspaceId === ws && (!type || r.type === type))

test('first use creates an account with the plan allowance and a one month period', async () => {
  const before = Date.now()
  const a = await ensureAccount('ws_a', 'starter')
  assert.equal(a.monthlyAllowance, 250)
  assert.equal(a.used, 0)
  assert.equal(a.reserved, 0)
  assert.ok(new Date(a.periodStart).getTime() >= before)
  assert.equal(new Date(a.periodEnd).getTime(), addMonths(a.periodStart).getTime())
  assert.equal((await ensureAccount('ws_g', 'growth')).monthlyAllowance, 800)
  assert.equal((await ensureAccount('ws_p', 'pro')).monthlyAllowance, 1800)
})

test('reserve holds credits, settle charges them once, ledger is append-only', async () => {
  const r = await reserve('ws_a', 'starter', 'postPack', 2, { channel: 'x' })
  assert.equal(acc('ws_a').reserved, 2)
  assert.equal(acc('ws_a').used, 0)
  assert.equal(await settle(r), true)
  assert.equal(acc('ws_a').reserved, 0)
  assert.equal(acc('ws_a').used, 2)
  assert.equal(await settle(r), false, 'second settle is a no-op')
  assert.equal(await refund(r), false, 'refund after settle is a no-op')
  assert.equal(acc('ws_a').used, 2)
  assert.deepEqual(ledger('ws_a').map((e) => e.type), ['reserve', 'settle'])
  assert.equal(ledger('ws_a', 'settle')[0].refId, r.id)
  assert.equal(ledger('ws_a', 'settle')[0].status, 'settled')
})

test('refund returns reserved credits and records a refund entry', async () => {
  const r = await reserve('ws_a', 'starter', 'postPack', 2)
  assert.equal(await refund(r), true)
  assert.equal(acc('ws_a').reserved, 0)
  assert.equal(acc('ws_a').used, 0)
  assert.equal(await settle(r), false)
  assert.deepEqual(ledger('ws_a').map((e) => e.type), ['reserve', 'refund'])
})

test('concurrent reserves never overdraft the balance', async () => {
  const attempts = 200
  const results = await Promise.allSettled(
    Array.from({ length: attempts }, () => reserve('ws_race', 'starter', 'postPack', 2)),
  )
  const won = results.filter((r) => r.status === 'fulfilled')
  const lost = results.filter((r) => r.status === 'rejected')
  assert.equal(won.length, 125, '250 credits / 2 per pack')
  assert.equal(lost.length, attempts - 125)
  for (const r of lost) {
    assert.ok(r.reason instanceof CreditsError)
    assert.equal(r.reason.code, 'CREDITS_EXHAUSTED')
    assert.equal(r.reason.status, 402)
  }
  assert.equal(acc('ws_race').reserved, 250)
  await Promise.all(won.map((r) => settle(r.value)))
  assert.equal(acc('ws_race').used, 250)
  assert.equal(acc('ws_race').reserved, 0)
  assert.equal((await balance('ws_race', 'starter')).balance, 0)
})

test('at zero credits reserve fails with 402 CREDITS_EXHAUSTED and books nothing', async () => {
  await ensureAccount('ws_z', 'starter')
  acc('ws_z').used = 249
  await assert.rejects(reserve('ws_z', 'starter', 'postPack', 2), (err) => {
    assert.equal(err.code, 'CREDITS_EXHAUSTED')
    assert.equal(err.status, 402)
    return true
  })
  assert.equal(acc('ws_z').reserved, 0)
  assert.equal(ledger('ws_z').length, 0)
})

test('an ended period rolls forward, resets used and keeps no rollover', async () => {
  const now = new Date()
  const start = addMonths(now, -3)
  await ensureAccount('ws_roll', 'starter')
  Object.assign(acc('ws_roll'), { periodStart: start, periodEnd: addMonths(start), used: 240 })

  const a = await ensureAccount('ws_roll', 'starter', now)
  assert.equal(a.used, 0)
  assert.equal(a.monthlyAllowance, 250)
  assert.ok(new Date(a.periodStart) <= now)
  assert.ok(new Date(a.periodEnd) > now)
  assert.equal(new Date(a.periodEnd).getTime(), addMonths(a.periodStart).getTime())
  const b = await balance('ws_roll', 'starter')
  assert.equal(b.balance, 250, 'unused credits from the old period are gone')
})

test('a roll takes usage past the allowance out of top-ups', async () => {
  const now = new Date()
  const start = addMonths(now, -1)
  await ensureAccount('ws_top', 'starter')
  Object.assign(acc('ws_top'), { periodStart: start, periodEnd: now, used: 300, topupBalance: 400 })
  const a = await ensureAccount('ws_top', 'starter', new Date(now.getTime() + 1000))
  assert.equal(a.topupBalance, 350)
  assert.equal(a.used, 0)
})

test('two concurrent rolls apply once', async () => {
  const now = new Date()
  await ensureAccount('ws_two', 'starter')
  Object.assign(acc('ws_two'), { periodEnd: new Date(now.getTime() - 1000), used: 10 })
  const [a, b] = await Promise.all([ensureAccount('ws_two', 'starter', now), ensureAccount('ws_two', 'starter', now)])
  assert.equal(new Date(a.periodEnd).getTime(), new Date(b.periodEnd).getTime())
  assert.equal(acc('ws_two').used, 0)
})

test('plan change updates the monthly allowance', async () => {
  await ensureAccount('ws_up', 'starter')
  const a = await ensureAccount('ws_up', 'growth')
  assert.equal(a.monthlyAllowance, 800)
  assert.equal(a.plan, 'growth')
})

test('alert levels at 80 and 100 percent', () => {
  const base = { monthlyAllowance: 250, topupBalance: 0, reserved: 0 }
  assert.equal(alertLevel({ ...base, used: 0 }), 'none')
  assert.equal(alertLevel({ ...base, used: 199 }), 'none')
  assert.equal(alertLevel({ ...base, used: 200 }), '80')
  assert.equal(alertLevel({ ...base, used: 198, reserved: 2 }), '80')
  assert.equal(alertLevel({ ...base, used: 250 }), '100')
  assert.equal(alertLevel({ ...base, monthlyAllowance: 0, used: 0 }), '100')
})

test('balance payload has the contract fields', async () => {
  const b = await balance('ws_b', 'starter')
  assert.deepEqual(Object.keys(b).sort(), [
    'alert', 'balance', 'costs', 'monthlyAllowance', 'periodEnd', 'periodStart', 'plan', 'reserved', 'topupBalance', 'used',
  ])
  assert.deepEqual(b.costs, { postPack: 2, image: 6, templateVideo: 3, aiVideo: 100, trendScan: 1 })
  assert.equal(b.balance, 250)
  assert.equal(b.alert, 'none')
})

test('addMonths clamps to the last day of shorter months', () => {
  assert.equal(addMonths(new Date('2026-01-31T10:00:00Z')).toISOString(), '2026-02-28T10:00:00.000Z')
  assert.equal(addMonths(new Date('2026-12-15T00:00:00Z')).toISOString(), '2027-01-15T00:00:00.000Z')
})

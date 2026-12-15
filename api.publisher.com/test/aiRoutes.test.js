// /api/ai routes: credits, ideas (charge once, refund on failure), approval, isolation.
// Subscription, Draft, ScheduledPost and ApiConfig are stubbed; stores are in memory; fetch is mocked.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { Subscription } from '../src/models/Subscription.js'
import { Draft } from '../src/models/Draft.js'
import { ScheduledPost } from '../src/models/ScheduledPost.js'
import { PublishedPost } from '../src/models/PublishedPost.js'
import { ApiConfig } from '../src/models/ApiConfig.js'
import { setCreditStore } from '../src/lib/creditStore.js'
import { setIdeaStore } from '../src/ai/ideaStore.js'
import aiRouter from '../src/routes/ai.js'
import publishRouter from '../src/routes/publish.js'
import { createMemoryCreditStore, createMemoryIdeaStore } from './_memoryAiStores.js'

const originals = {
  subFindOne: Subscription.findOne,
  subCreate: Subscription.create,
  draftUpsert: Draft.findOneAndUpdate,
  schedCreate: ScheduledPost.create,
  pubCreate: PublishedPost.create,
  cfgFindOne: ApiConfig.findOne,
}
const originalFetch = globalThis.fetch
let savedKey
let credits
let ideas
let drafts
let scheduled
let published
let fetchCalls

const subs = {
  user_a: { workspaceId: 'user_a', plan: 'starter', status: 'active', userEmail: 'a@example.com' },
  user_b: { workspaceId: 'user_b', plan: 'growth', status: 'active', userEmail: 'b@example.com' },
}

beforeEach(() => {
  savedKey = process.env.ANTHROPIC_API_KEY
  process.env.ANTHROPIC_API_KEY = 'test-key-not-real'
  credits = createMemoryCreditStore()
  ideas = createMemoryIdeaStore()
  setCreditStore(credits)
  setIdeaStore(ideas)
  drafts = []
  scheduled = []
  published = []
  Subscription.findOne = async ({ workspaceId }) => subs[workspaceId] || null
  Subscription.create = async (doc) => ({ ...doc, save: async () => {} })
  Draft.findOneAndUpdate = async (filter, doc) => {
    drafts.push(doc)
    return { ...doc }
  }
  ScheduledPost.create = async (doc) => {
    const row = { ...doc, _id: `sched_${scheduled.length + 1}` }
    scheduled.push(row)
    return row
  }
  PublishedPost.create = async (doc) => published.push(doc)
  ApiConfig.findOne = () => ({ lean: async () => null })
  mockModel(goodOutput())
})

afterEach(() => {
  Subscription.findOne = originals.subFindOne
  Subscription.create = originals.subCreate
  Draft.findOneAndUpdate = originals.draftUpsert
  ScheduledPost.create = originals.schedCreate
  PublishedPost.create = originals.pubCreate
  ApiConfig.findOne = originals.cfgFindOne
  globalThis.fetch = originalFetch
  setCreditStore()
  setIdeaStore()
  if (savedKey === undefined) delete process.env.ANTHROPIC_API_KEY
  else process.env.ANTHROPIC_API_KEY = savedKey
})

function goodOutput() {
  return {
    ideas: [
      { angle: 'Behind the scenes', copy: { x: 'How we stitch every pair.', linkedin: 'A look at our workshop.' }, tags: ['shoes', 'craft'] },
      { angle: 'Over the limit', copy: { x: 'y'.repeat(300), linkedin: 'Fine' }, tags: [] },
      { angle: 'Customer care', copy: { x: 'Care tips for leather.', linkedin: 'Care tips for leather.' }, tags: ['care'] },
    ],
  }
}

function mockModel(data, status = 200) {
  fetchCalls = 0
  globalThis.fetch = async () => {
    fetchCalls += 1
    if (status !== 200) return { ok: false, status, json: async () => ({ error: { type: 'api_error' } }) }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        model: 'claude-sonnet-5-5',
        stop_reason: 'end_turn',
        content: [{ type: 'text', text: JSON.stringify(data) }],
        usage: { input_tokens: 1, output_tokens: 1 },
      }),
    }
  }
}

function call(router, method, url, { body = {}, ws = 'user_a' } = {}) {
  const [path, qs = ''] = url.split('?')
  return new Promise((resolve, reject) => {
    const req = {
      method,
      url,
      path,
      headers: { 'x-user-email': subs[ws]?.userEmail || 'nobody@example.com' },
      query: Object.fromEntries(new URLSearchParams(qs)),
      body,
      workspaceId: ws,
    }
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code
        return this
      },
      json(payload) {
        resolve({ status: this.statusCode, body: payload })
      },
    }
    router(req, res, (err) => (err ? reject(err) : reject(new Error(`no route ${method} ${url}`))))
  })
}

const ai = (method, url, opts) => call(aiRouter, method, url, opts)
const ideaBody = { topic: 'Handmade leather shoes', channels: ['x', 'linkedin'], count: 3 }
const future = () => new Date(Date.now() + 86_400_000).toISOString()

async function makeIdeas(ws = 'user_a') {
  const out = await ai('POST', '/ai/ideas', { body: ideaBody, ws })
  assert.equal(out.status, 200, JSON.stringify(out.body))
  return out.body.ideas
}

test('GET /ai/credits returns the contract shape from real ledger state', async () => {
  delete process.env.ANTHROPIC_API_KEY
  const out = await ai('GET', '/ai/credits')
  assert.equal(out.status, 200)
  const b = out.body
  assert.equal(b.ok, true)
  assert.equal(b.plan, 'starter')
  assert.equal(b.monthlyAllowance, 250)
  assert.equal(b.used, 0)
  assert.equal(b.balance, 250)
  assert.equal(b.alert, 'none')
  assert.equal(b.aiConfigured, false)
  assert.deepEqual(b.costs, { postPack: 2, image: 6, templateVideo: 3, aiVideo: 100, trendScan: 1 })
  assert.ok(Date.parse(b.periodStart) < Date.parse(b.periodEnd))
})

test('AI routes need an active plan with compose', async () => {
  const out = await ai('GET', '/ai/credits', { ws: 'user_none' })
  assert.equal(out.status, 403)
  assert.equal(out.body.code, 'PLAN_REQUIRED')
})

test('POST /ai/ideas without a key is 503 AI_NOT_CONFIGURED and charges nothing', async () => {
  delete process.env.ANTHROPIC_API_KEY
  const out = await ai('POST', '/ai/ideas', { body: ideaBody })
  assert.equal(out.status, 503)
  assert.deepEqual(out.body, { ok: false, code: 'AI_NOT_CONFIGURED', error: 'AI is not configured on this server yet.' })
  assert.equal(fetchCalls, 0)
  assert.equal(credits.state.ledger.length, 0)
})

test('POST /ai/ideas validates channels and topic before charging', async () => {
  let out = await ai('POST', '/ai/ideas', { body: { ...ideaBody, channels: ['x', 'friendster'] } })
  assert.equal(out.status, 400)
  assert.equal(out.body.code, 'INVALID_CHANNEL')
  out = await ai('POST', '/ai/ideas', { body: { ...ideaBody, topic: 'no' } })
  assert.equal(out.status, 400)
  assert.equal(out.body.ok, false)
  assert.equal(fetchCalls, 0)
  assert.equal(credits.state.ledger.length, 0)
})

test('POST /ai/ideas charges one post pack once and drops over-limit ideas', async () => {
  const out = await ai('POST', '/ai/ideas', { body: ideaBody })
  assert.equal(out.status, 200)
  assert.equal(out.body.creditsCharged, 2)
  assert.equal(out.body.balance, 248)
  assert.equal(fetchCalls, 1)
  assert.equal(out.body.ideas.length, 2)
  for (const idea of out.body.ideas) {
    assert.deepEqual(Object.keys(idea).sort(), ['angle', 'copy', 'id', 'status', 'tags'])
    assert.equal(idea.status, 'draft')
    assert.ok(idea.copy.x.length <= 280)
  }
  assert.deepEqual(credits.state.ledger.map((e) => e.type), ['reserve', 'settle'])
  const acc = credits.state.accounts.get('user_a')
  assert.equal(acc.used, 2)
  assert.equal(acc.reserved, 0)
  assert.equal(drafts.length + scheduled.length + published.length, 0, 'generation never creates posts')
})

test('provider failure refunds the reservation', async () => {
  mockModel(null, 500)
  const out = await ai('POST', '/ai/ideas', { body: ideaBody })
  assert.equal(out.status, 502)
  assert.equal(out.body.code, 'AI_PROVIDER_ERROR')
  assert.deepEqual(credits.state.ledger.map((e) => e.type), ['reserve', 'refund'])
  const acc = credits.state.accounts.get('user_a')
  assert.equal(acc.used, 0)
  assert.equal(acc.reserved, 0)
  assert.equal(ideas.state.ideas.length, 0)
})

test('output with no idea inside the limits refunds too', async () => {
  mockModel({ ideas: [{ angle: 'a', copy: { x: 'z'.repeat(400), linkedin: 'ok' }, tags: [] }] })
  const out = await ai('POST', '/ai/ideas', { body: ideaBody })
  assert.equal(out.status, 502)
  assert.equal(out.body.code, 'AI_INVALID_OUTPUT')
  assert.equal(credits.state.accounts.get('user_a').used, 0)
})

test('at zero credits ideas return 402 CREDITS_EXHAUSTED without calling the model', async () => {
  await ai('GET', '/ai/credits')
  credits.state.accounts.get('user_a').used = 250
  const out = await ai('POST', '/ai/ideas', { body: ideaBody })
  assert.equal(out.status, 402)
  assert.equal(out.body.code, 'CREDITS_EXHAUSTED')
  assert.equal(fetchCalls, 0)
  const meter = await ai('GET', '/ai/credits')
  assert.equal(meter.body.alert, '100')
  assert.equal(meter.body.balance, 0)
})

test('at zero credits the schedule route is untouched (passes the gate, no credit check)', async () => {
  await ai('GET', '/ai/credits')
  credits.state.accounts.get('user_a').used = 250
  const out = await call(publishRouter, 'POST', '/schedule', { body: {} })
  assert.equal(out.status, 400)
  assert.equal(out.body.error, 'No platforms selected.')
  assert.equal(credits.state.ledger.length, 0)
})

test('approve without scheduledAt creates drafts through the shared draft path', async () => {
  const [first] = await makeIdeas()
  const out = await ai('POST', `/ai/ideas/${first.id}/approve`, { body: {} })
  assert.equal(out.status, 200)
  assert.equal(out.body.kind, 'draft')
  assert.equal(typeof out.body.id, 'string')
  assert.equal(drafts.length, 2, 'x and linkedin copy differ, one draft each')
  const x = drafts.find((d) => d.platforms.x)
  assert.equal(x.body, first.copy.x)
  assert.deepEqual(x.hashtags.map((h) => h.platforms), [{}, {}], 'no tag line on X')
  assert.equal(scheduled.length, 0)
  assert.equal(published.length, 0)
  const list = await ai('GET', '/ai/ideas?status=approved')
  assert.equal(list.body.ideas.length, 1)
  assert.equal(list.body.ideas[0].id, first.id)
})

test('approve with scheduledAt creates a ScheduledPost and identical copy shares one post', async () => {
  const list = await makeIdeas()
  const care = list.find((i) => i.copy.x === i.copy.linkedin)
  const out = await ai('POST', `/ai/ideas/${care.id}/approve`, { body: { scheduledAt: future(), channels: ['x'] } })
  assert.equal(out.status, 200, JSON.stringify(out.body))
  assert.equal(out.body.kind, 'scheduled')
  assert.equal(scheduled.length, 1)
  assert.deepEqual(scheduled[0].platforms, ['x'])
  assert.equal(scheduled[0].status, 'scheduled')
  assert.equal(drafts.length, 0)
  assert.equal(published.length, 0, 'scheduling never publishes now')
  const again = await ai('POST', `/ai/ideas/${care.id}/approve`, { body: {} })
  assert.equal(again.status, 409)
})

test('approve with a past time is rejected and the idea stays a draft', async () => {
  const [first] = await makeIdeas()
  const out = await ai('POST', `/ai/ideas/${first.id}/approve`, {
    body: { scheduledAt: new Date(Date.now() - 60_000).toISOString() },
  })
  assert.equal(out.status, 400)
  assert.equal(out.body.code, 'SCHEDULE_INVALID')
  assert.equal(scheduled.length, 0)
  const idea = ideas.state.ideas.find((i) => String(i._id) === first.id)
  assert.equal(idea.status, 'draft')
  assert.equal(idea.lockedAt, null)
})

test('approve rejects channels outside the idea', async () => {
  const [first] = await makeIdeas()
  const out = await ai('POST', `/ai/ideas/${first.id}/approve`, { body: { channels: ['tiktok'] } })
  assert.equal(out.status, 400)
  assert.equal(out.body.code, 'INVALID_CHANNEL')
})

test('reject never creates or publishes a post', async () => {
  const [first] = await makeIdeas()
  const calls = fetchCalls
  const out = await ai('POST', `/ai/ideas/${first.id}/reject`)
  assert.deepEqual(out.body, { ok: true })
  assert.equal(drafts.length + scheduled.length + published.length, 0)
  assert.equal(fetchCalls, calls)
  const approve = await ai('POST', `/ai/ideas/${first.id}/approve`, { body: {} })
  assert.equal(approve.status, 409)
})

test('PATCH edits copy and tags while draft, enforces X 280', async () => {
  const [first] = await makeIdeas()
  let out = await ai('PATCH', `/ai/ideas/${first.id}`, { body: { copy: { x: 'New X copy' }, tags: ['#New', 'new'] } })
  assert.equal(out.status, 200)
  assert.equal(out.body.idea.copy.x, 'New X copy')
  assert.equal(out.body.idea.copy.linkedin, first.copy.linkedin)
  assert.deepEqual(out.body.idea.tags, ['New'])
  out = await ai('PATCH', `/ai/ideas/${first.id}`, { body: { copy: { x: 'q'.repeat(281) } } })
  assert.equal(out.status, 400)
  assert.equal(out.body.code, 'CHANNEL_LIMIT')
  out = await ai('PATCH', `/ai/ideas/${first.id}`, { body: { copy: { tiktok: 'hi' } } })
  assert.equal(out.body.code, 'INVALID_CHANNEL')
  await ai('POST', `/ai/ideas/${first.id}/reject`)
  out = await ai('PATCH', `/ai/ideas/${first.id}`, { body: { tags: ['late'] } })
  assert.equal(out.status, 409)
})

test('workspace isolation for ideas and credits', async () => {
  const [mine] = await makeIdeas('user_a')
  for (const [method, url, body] of [
    ['PATCH', `/ai/ideas/${mine.id}`, { tags: ['x'] }],
    ['POST', `/ai/ideas/${mine.id}/approve`, {}],
    ['POST', `/ai/ideas/${mine.id}/reject`, {}],
  ]) {
    const out = await ai(method, url, { body, ws: 'user_b' })
    assert.equal(out.status, 404, `${method} ${url}`)
  }
  assert.equal((await ai('GET', '/ai/ideas', { ws: 'user_b' })).body.ideas.length, 0)
  assert.equal((await ai('GET', '/ai/ideas', { ws: 'user_a' })).body.ideas.length, 2)
  const b = await ai('GET', '/ai/credits', { ws: 'user_b' })
  assert.equal(b.body.plan, 'growth')
  assert.equal(b.body.used, 0)
  assert.equal(b.body.balance, 800)
  assert.equal(drafts.length, 0)
})

test('GET /ai/ideas rejects an unknown status filter', async () => {
  const out = await ai('GET', '/ai/ideas?status=live')
  assert.equal(out.status, 400)
})

test('GET /ai/usage reports the period, actions and recent entries', async () => {
  await makeIdeas()
  mockModel(null, 500)
  await ai('POST', '/ai/ideas', { body: ideaBody })
  ideas.state.totals = { postsPublished: 4, postsScheduled: 2 }
  const out = await ai('GET', '/ai/usage?days=30')
  assert.equal(out.status, 200)
  const u = out.body
  assert.equal(u.used, 2)
  assert.equal(u.allowance, 250)
  assert.deepEqual(u.byAction, [{ action: 'postPack', count: 1, credits: 2 }])
  assert.deepEqual(u.recent.map((r) => r.status), ['refunded', 'settled'])
  assert.equal(u.recent[1].channel, 'x,linkedin')
  assert.deepEqual(u.totals, { postsPublished: 4, postsScheduled: 2 })
  assert.equal(u.since, undefined)
  assert.equal((await ai('GET', '/ai/usage?days=0')).status, 400)
})

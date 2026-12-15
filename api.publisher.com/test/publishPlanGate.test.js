// POST /publish and /schedule require the 'compose' plan feature. Subscription is stubbed in memory.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { Subscription } from '../src/models/Subscription.js'
import publishRouter from '../src/routes/publish.js'

const original = { findOne: Subscription.findOne, create: Subscription.create }
let sub
let created

beforeEach(() => {
  sub = null
  created = 0
  Subscription.findOne = async () => sub
  Subscription.create = async (doc) => {
    created += 1
    sub = { ...doc, save: async () => {} }
    return sub
  }
})

afterEach(() => Object.assign(Subscription, original))

/** POST with an empty body: passing the gate lands on the route's own 400 validation. */
function post(path, { email = 'user@example.com', workspaceId = 'user_w' } = {}) {
  return new Promise((resolve, reject) => {
    const req = {
      method: 'POST',
      url: path,
      headers: { 'x-user-email': email },
      query: {},
      body: {},
      workspaceId,
    }
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code
        return this
      },
      json(body) {
        resolve({ status: this.statusCode, body })
      },
    }
    publishRouter(req, res, (err) => (err ? reject(err) : reject(new Error('no route'))))
  })
}

for (const path of ['/publish', '/schedule']) {
  test(`${path}: no subscription is created as none/unpaid and gets 403 PLAN_REQUIRED`, async () => {
    const out = await post(path)
    assert.equal(out.status, 403)
    assert.equal(out.body.code, 'PLAN_REQUIRED')
    assert.equal(out.body.feature, 'compose')
    assert.equal(out.body.plan, 'none')
    assert.equal(created, 1)
    assert.equal(sub.plan, 'none')
    assert.equal(sub.status, 'unpaid')
  })

  test(`${path}: pending or rejected payment is still blocked`, async () => {
    for (const status of ['pending', 'rejected', 'unpaid']) {
      sub = { workspaceId: 'user_w', plan: 'starter', status, userEmail: 'user@example.com' }
      assert.equal((await post(path)).status, 403)
    }
  })

  test(`${path}: every active paid plan passes the gate`, async () => {
    for (const plan of ['starter', 'growth', 'pro']) {
      sub = { workspaceId: 'user_w', plan, status: 'active', userEmail: 'user@example.com' }
      const out = await post(path)
      assert.equal(out.status, 400)
      assert.equal(out.body.error, 'No platforms selected.')
    }
  })

  test(`${path}: admin passes without a plan`, async () => {
    const out = await post(path, { email: process.env.ADMIN_EMAIL || 'aftabahmadkhan.dev@gmail.com' })
    assert.equal(out.status, 400)
  })

  test(`${path}: missing workspace is 401`, async () => {
    assert.equal((await post(path, { workspaceId: null })).status, 401)
  })
}

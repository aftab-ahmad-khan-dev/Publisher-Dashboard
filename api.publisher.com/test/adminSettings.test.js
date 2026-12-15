// Admin settings routes: server-side admin enforcement, validation, and value-free audit log.
// Runs without CLERK_SECRET_KEY, so requirePlatformAdmin uses the dev X-Admin-Email path.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { PlatformSetting } from '../src/models/PlatformSetting.js'
import { AuditLog } from '../src/models/AuditLog.js'
import { ADMIN_EMAIL } from '../src/middleware/admin.js'
import { clearSettingsCache } from '../src/lib/platformSettings.js'
import adminSettingsRouter from '../src/routes/adminSettings.js'

const BANKS = [
  {
    id: 'meezan',
    name: 'Example Bank',
    accountTitle: 'Holder Name Xyz',
    accountNumber: '00300108870000',
    iban: 'PK00MEZN0000000000000000',
    branch: 'Main Branch Qrs',
    note: 'Note text Uvw',
  },
]

const original = {
  findOne: PlatformSetting.findOne,
  findOneAndUpdate: PlatformSetting.findOneAndUpdate,
  create: AuditLog.create,
}
let writes
let audits
let saved

beforeEach(() => {
  writes = []
  audits = []
  saved = { key: process.env.ENCRYPTION_KEY, env: process.env.NODE_ENV }
  process.env.ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex')
  process.env.NODE_ENV = 'test'
  clearSettingsCache()
  PlatformSetting.findOne = () => ({ lean: async () => null })
  PlatformSetting.findOneAndUpdate = (q, update) => ({
    lean: async () => {
      const doc = { key: q.key, ...update.$set, updatedAt: new Date() }
      writes.push(doc)
      return doc
    },
  })
  AuditLog.create = async (doc) => {
    audits.push(doc)
    return doc
  }
})

afterEach(() => {
  Object.assign(PlatformSetting, { findOne: original.findOne, findOneAndUpdate: original.findOneAndUpdate })
  AuditLog.create = original.create
  clearSettingsCache()
  for (const [name, value] of [['ENCRYPTION_KEY', saved.key], ['NODE_ENV', saved.env]]) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
})

function call(method, path, { email, body } = {}) {
  return new Promise((resolve, reject) => {
    const req = {
      method,
      url: path,
      headers: email ? { 'x-admin-email': email } : {},
      query: {},
      body: body ?? {},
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
    adminSettingsRouter(req, res, (err) => (err ? reject(err) : reject(new Error('no route'))))
  })
}

for (const [method, path] of [
  ['GET', '/admin/settings/bank-details'],
  ['PUT', '/admin/settings/bank-details'],
  ['GET', '/admin/audit-log'],
]) {
  test(`${method} ${path}: non-admin gets 403`, async () => {
    const out = await call(method, path, { email: 'someone@example.com', body: { banks: BANKS } })
    assert.equal(out.status, 403)
    assert.equal(out.body.ok, false)
    assert.equal(writes.length, 0)
    assert.equal(audits.length, 0)
  })

  test(`${method} ${path}: no identity gets 403`, async () => {
    const out = await call(method, path, { body: { banks: BANKS } })
    assert.equal(out.status, 403)
    assert.equal(writes.length, 0)
  })
}

test('production without Clerk refuses even the admin header', async () => {
  process.env.NODE_ENV = 'production'
  const out = await call('PUT', '/admin/settings/bank-details', { email: ADMIN_EMAIL, body: { banks: BANKS } })
  assert.equal(out.status, 403)
  assert.equal(writes.length, 0)
})

test('admin GET returns allowed ids and source', async () => {
  const out = await call('GET', '/admin/settings/bank-details', { email: ADMIN_EMAIL })
  assert.equal(out.status, 200)
  assert.deepEqual(out.body.allowedIds, ['jazzcash', 'ubl', 'nayapay', 'meezan'])
  assert.ok(['env', 'none'].includes(out.body.source))
})

test('admin PUT rejects invalid input with 400 and writes nothing', async () => {
  for (const banks of ['nope', [{ id: 'paypal', accountNumber: '1' }], [{ id: 'ubl', accountNumber: 5 }]]) {
    const out = await call('PUT', '/admin/settings/bank-details', { email: ADMIN_EMAIL, body: { banks } })
    assert.equal(out.status, 400)
    assert.ok(out.body.errors.length > 0)
  }
  assert.equal(writes.length, 0)
  assert.equal(audits.length, 0)
})

test('admin PUT saves, encrypts at rest, and audits without values', async () => {
  const out = await call('PUT', '/admin/settings/bank-details', { email: ADMIN_EMAIL, body: { banks: BANKS } })
  assert.equal(out.status, 200)
  assert.deepEqual(out.body.banks, BANKS)
  assert.equal(out.body.updatedBy, ADMIN_EMAIL)

  assert.equal(writes.length, 1)
  assert.ok(String(writes[0].value).startsWith('enc:v1:'))

  assert.equal(audits.length, 1)
  const entry = audits[0]
  assert.equal(entry.actor, ADMIN_EMAIL)
  assert.equal(entry.action, 'setting.update')
  assert.equal(entry.target, 'billing.bankDetails')
  const serialized = JSON.stringify(entry)
  for (const field of ['name', 'accountTitle', 'accountNumber', 'iban', 'branch', 'note']) {
    assert.ok(!serialized.includes(BANKS[0][field]), `audit log leaked ${field}`)
  }
  assert.ok(!serialized.includes('enc:v1:'))
})

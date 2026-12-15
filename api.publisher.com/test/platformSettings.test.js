// PlatformSetting cache, secret encoding, and bank details read order. Models are stubbed in memory.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { PlatformSetting } from '../src/models/PlatformSetting.js'
import { AuditLog } from '../src/models/AuditLog.js'
import {
  SETTING_KEYS,
  SETTINGS_CACHE_TTL_MS,
  getSetting,
  setSetting,
  clearSettingsCache,
  setSettingsClock,
} from '../src/lib/platformSettings.js'
import { loadBankDetails, validateBankDetailsInput } from '../src/lib/bankSettings.js'
import { ENC_PREFIX } from '../src/lib/tokenVault.js'
import billingRouter from '../src/routes/billing.js'

const KEY = SETTING_KEYS.BANK_DETAILS
const DB_BANKS = [
  { id: 'meezan', name: 'Db Bank', accountTitle: 'Db Holder', accountNumber: '111122223333', iban: 'PK00DB', branch: '', note: '' },
]
const ENV_BANKS = [
  { id: 'ubl', name: 'Env Bank', accountTitle: 'Env Holder', accountNumber: '999988887777', iban: '', branch: '', note: '' },
]

const original = {
  findOne: PlatformSetting.findOne,
  findOneAndUpdate: PlatformSetting.findOneAndUpdate,
  create: AuditLog.create,
}
let store
let reads
let failReads
let audits
let clock
let savedEnv

beforeEach(() => {
  store = new Map()
  reads = 0
  failReads = false
  audits = []
  clock = 1_000_000
  savedEnv = { key: process.env.ENCRYPTION_KEY, banks: process.env.BANK_DETAILS_JSON, env: process.env.NODE_ENV }
  process.env.ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex')
  process.env.NODE_ENV = 'test'
  delete process.env.BANK_DETAILS_JSON
  setSettingsClock(() => clock)
  clearSettingsCache()
  PlatformSetting.findOne = (q) => ({
    lean: async () => {
      reads += 1
      if (failReads) throw new Error('db down')
      return store.get(q.key) || null
    },
  })
  PlatformSetting.findOneAndUpdate = (q, update) => ({
    lean: async () => {
      const doc = { key: q.key, ...update.$set, updatedAt: new Date(clock) }
      store.set(q.key, doc)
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
  setSettingsClock()
  clearSettingsCache()
  for (const [name, value] of [['ENCRYPTION_KEY', savedEnv.key], ['BANK_DETAILS_JSON', savedEnv.banks], ['NODE_ENV', savedEnv.env]]) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
})

test('cache: repeated reads within the TTL hit the database once', async () => {
  store.set('plain.key', { key: 'plain.key', value: 42 })
  assert.equal(await getSetting('plain.key'), 42)
  assert.equal(await getSetting('plain.key'), 42)
  assert.equal(reads, 1)
})

test('cache: expires after the TTL so other instances converge', async () => {
  store.set('plain.key', { key: 'plain.key', value: 'a' })
  await getSetting('plain.key')
  store.set('plain.key', { key: 'plain.key', value: 'b' })
  clock += SETTINGS_CACHE_TTL_MS - 1
  assert.equal(await getSetting('plain.key'), 'a')
  clock += 2
  assert.equal(await getSetting('plain.key'), 'b')
  assert.equal(reads, 2)
})

test('cache: a write refreshes the local cache without a re-read', async () => {
  await getSetting(KEY)
  await setSetting(KEY, DB_BANKS, { actor: 'admin@example.com' })
  assert.deepEqual(await getSetting(KEY), DB_BANKS)
  assert.equal(reads, 1)
})

test('cache: a database error serves the last cached value', async () => {
  store.set('plain.key', { key: 'plain.key', value: 7 })
  await getSetting('plain.key')
  clock += SETTINGS_CACHE_TTL_MS + 1
  failReads = true
  assert.equal(await getSetting('plain.key'), 7)
})

test('secret settings are stored encrypted and decoded on read', async () => {
  await setSetting(KEY, DB_BANKS, { actor: 'admin@example.com' })
  const raw = store.get(KEY).value
  assert.equal(typeof raw, 'string')
  assert.ok(raw.startsWith(ENC_PREFIX))
  assert.ok(!raw.includes(DB_BANKS[0].accountNumber))
  clearSettingsCache()
  assert.deepEqual(await getSetting(KEY), DB_BANKS)
})

test('bank details: database record wins over BANK_DETAILS_JSON', async () => {
  process.env.BANK_DETAILS_JSON = JSON.stringify(ENV_BANKS)
  await setSetting(KEY, DB_BANKS)
  clearSettingsCache()
  const out = await loadBankDetails()
  assert.equal(out.source, 'database')
  assert.deepEqual(out.banks, DB_BANKS)
})

test('bank details: an empty database list is respected (no env fallback)', async () => {
  process.env.BANK_DETAILS_JSON = JSON.stringify(ENV_BANKS)
  await setSetting(KEY, [])
  const out = await loadBankDetails()
  assert.equal(out.source, 'database')
  assert.deepEqual(out.banks, [])
})

test('bank details: env fallback only when no database record exists', async () => {
  process.env.BANK_DETAILS_JSON = JSON.stringify(ENV_BANKS)
  const out = await loadBankDetails()
  assert.equal(out.source, 'env')
  assert.deepEqual(out.banks, ENV_BANKS)
})

test('bank details: nothing configured yields [] and never throws', async () => {
  assert.deepEqual(await loadBankDetails(), { banks: [], source: 'none', updatedAt: null, updatedBy: '' })
  failReads = true
  clearSettingsCache()
  assert.deepEqual((await loadBankDetails()).banks, [])
})

test('bank details: an undecryptable record falls back to env instead of crashing', async () => {
  store.set(KEY, { key: KEY, value: `${ENC_PREFIX}AAAA:BBBB:CCCC` })
  process.env.BANK_DETAILS_JSON = JSON.stringify(ENV_BANKS)
  const out = await loadBankDetails()
  assert.equal(out.source, 'env')
})

test('GET /billing/banks keeps the { ok, banks, prices } shape and reads the database', async () => {
  await setSetting(KEY, DB_BANKS)
  const body = await new Promise((resolve, reject) => {
    const req = { method: 'GET', url: '/billing/banks', headers: {}, query: {} }
    const res = { statusCode: 200, status(c) { this.statusCode = c; return this }, json: resolve }
    billingRouter(req, res, (err) => reject(err || new Error('no route')))
  })
  assert.equal(body.ok, true)
  assert.deepEqual(body.banks, DB_BANKS)
  assert.equal(typeof body.prices.starter, 'number')
})

test('validation: strict shape, known ids only, no duplicates', () => {
  assert.equal(validateBankDetailsInput('x').ok, false)
  assert.equal(validateBankDetailsInput([{ id: 'paypal', accountNumber: '1' }]).ok, false)
  assert.equal(validateBankDetailsInput([{ id: 'ubl', accountNumber: 123 }]).ok, false)
  assert.equal(validateBankDetailsInput([{ id: 'ubl' }]).ok, false)
  assert.equal(validateBankDetailsInput([{ id: 'ubl', accountNumber: '1', extra: 'x' }]).ok, false)
  assert.equal(
    validateBankDetailsInput([{ id: 'ubl', accountNumber: '1' }, { id: 'ubl', accountNumber: '2' }]).ok,
    false,
  )
  assert.equal(validateBankDetailsInput([{ id: 'ubl', accountNumber: 'x'.repeat(65) }]).ok, false)
  const ok = validateBankDetailsInput([{ id: ' ubl ', accountNumber: ' 12 ' }])
  assert.equal(ok.ok, true)
  assert.deepEqual(ok.banks[0], { id: 'ubl', name: '', accountTitle: '', accountNumber: '12', iban: '', branch: '', note: '' })
  assert.equal(validateBankDetailsInput([]).ok, true)
})

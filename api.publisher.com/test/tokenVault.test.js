import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import {
  encrypt,
  decrypt,
  isEncrypted,
  parseEncryptionKey,
  openSecretSections,
  sealSecretSections,
  ENC_PREFIX,
} from '../src/lib/tokenVault.js'

const HEX_KEY = crypto.randomBytes(32).toString('hex')
const FIELDS = { linkedin: ['accessToken', 'refreshToken'], meta: ['appSecret'] }
let saved

beforeEach(() => {
  saved = { key: process.env.ENCRYPTION_KEY, env: process.env.NODE_ENV }
  process.env.ENCRYPTION_KEY = HEX_KEY
  process.env.NODE_ENV = 'test'
})

afterEach(() => {
  for (const [name, value] of [['ENCRYPTION_KEY', saved.key], ['NODE_ENV', saved.env]]) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
})

test('round-trips and uses the versioned prefix', () => {
  const ct = encrypt('secret-token-ü')
  assert.ok(ct.startsWith(ENC_PREFIX))
  assert.ok(isEncrypted(ct))
  assert.ok(!ct.includes('secret-token'))
  assert.equal(decrypt(ct), 'secret-token-ü')
})

test('uses a fresh IV per call', () => {
  assert.notEqual(encrypt('same'), encrypt('same'))
})

test('passes through plaintext, empty and non-string values', () => {
  assert.equal(decrypt('legacy-plaintext'), 'legacy-plaintext')
  assert.equal(encrypt(''), '')
  assert.equal(encrypt(null), null)
  assert.equal(decrypt(undefined), undefined)
})

test('encrypt is idempotent on ciphertext', () => {
  const ct = encrypt('x')
  assert.equal(encrypt(ct), ct)
})

test('accepts base64 keys', () => {
  process.env.ENCRYPTION_KEY = Buffer.from(HEX_KEY, 'hex').toString('base64')
  const ct = encrypt('b64')
  process.env.ENCRYPTION_KEY = HEX_KEY
  assert.equal(decrypt(ct), 'b64')
})

test('rejects keys that are not 32 bytes', () => {
  assert.throws(() => parseEncryptionKey('short'), /32 bytes/)
  assert.throws(() => parseEncryptionKey(crypto.randomBytes(16).toString('hex')), /32 bytes/)
  assert.equal(parseEncryptionKey(''), null)
})

test('detects tampering and wrong keys', () => {
  const ct = encrypt('payload')
  const parts = ct.slice(ENC_PREFIX.length).split(':')
  const body = Buffer.from(parts[2], 'base64url')
  body[0] ^= 1
  const tampered = `${ENC_PREFIX}${parts[0]}:${parts[1]}:${body.toString('base64url')}`
  assert.throws(() => decrypt(tampered), /failed authentication/)

  process.env.ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex')
  assert.throws(() => decrypt(ct), /failed authentication/)
  assert.throws(() => decrypt(`${ENC_PREFIX}bad`), /Malformed/)
})

test('without a key: dev stores plaintext, production refuses', () => {
  delete process.env.ENCRYPTION_KEY
  assert.equal(encrypt('dev-secret'), 'dev-secret')
  process.env.NODE_ENV = 'production'
  assert.throws(() => encrypt('prod-secret'), /refusing to store secrets/)
  assert.throws(() => decrypt(`${ENC_PREFIX}a:b:c`), /not set/)
})

test('seal/open sections encrypt only listed fields', () => {
  const doc = {
    workspaceId: 'w1',
    linkedin: { clientId: 'cid', accessToken: 'at', refreshToken: '', tokenExpiresAt: null },
    meta: { appId: 'app', appSecret: 'sec' },
  }
  const sealed = sealSecretSections(doc, FIELDS)
  assert.equal(sealed.linkedin.clientId, 'cid')
  assert.equal(sealed.linkedin.refreshToken, '')
  assert.ok(isEncrypted(sealed.linkedin.accessToken))
  assert.ok(isEncrypted(sealed.meta.appSecret))
  assert.equal(doc.linkedin.accessToken, 'at', 'input not mutated')

  const opened = openSecretSections(sealed, FIELDS)
  assert.deepEqual(opened, doc)
})

test('open blanks undecryptable values on reads, keeps them on save paths', () => {
  const sealed = sealSecretSections({ meta: { appSecret: 'sec' } }, FIELDS)
  process.env.ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex')
  assert.equal(openSecretSections(sealed, FIELDS).meta.appSecret, '')
  const kept = openSecretSections(sealed, FIELDS, { keepOnError: true })
  assert.equal(kept.meta.appSecret, sealed.meta.appSecret)
})

test('production without a key: unchanged stored plaintext passes, new secrets are refused', () => {
  delete process.env.ENCRYPTION_KEY
  process.env.NODE_ENV = 'production'
  const existing = { meta: { appSecret: 'old' } }
  const same = sealSecretSections({ meta: { appSecret: 'old' } }, FIELDS, existing)
  assert.equal(same.meta.appSecret, 'old')
  assert.throws(
    () => sealSecretSections({ meta: { appSecret: 'new' } }, FIELDS, existing),
    /refusing to store secrets/,
  )
})

test('open/seal tolerate null docs and missing sections', () => {
  assert.equal(openSecretSections(null, FIELDS), null)
  assert.deepEqual(sealSecretSections({ workspaceId: 'w' }, FIELDS), { workspaceId: 'w' })
})

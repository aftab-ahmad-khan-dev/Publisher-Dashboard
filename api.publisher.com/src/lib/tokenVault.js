import crypto from 'node:crypto'
import { logger } from './logger.js'

/**
 * AES-256-GCM encryption for secrets stored in MongoDB.
 * Stored format: enc:v1:<iv>:<tag>:<ciphertext> (base64url parts).
 * Values without the prefix are treated as legacy plaintext and pass through decrypt().
 */
export const ENC_PREFIX = 'enc:v1:'
const IV_BYTES = 12
const TAG_BYTES = 16

let keyCache = { raw: undefined, key: null }
let warnedPlaintext = false

function isProduction() {
  return process.env.NODE_ENV === 'production'
}

/** Parse a 32-byte key from 64 hex chars or base64/base64url. Returns null when empty. */
export function parseEncryptionKey(raw) {
  const value = String(raw ?? '').trim()
  if (!value) return null
  let buf = null
  if (/^[0-9a-f]{64}$/i.test(value)) buf = Buffer.from(value, 'hex')
  else if (/^[A-Za-z0-9+/_-]+={0,2}$/.test(value)) buf = Buffer.from(value, 'base64')
  if (!buf || buf.length !== 32) {
    throw new Error('ENCRYPTION_KEY must be 32 bytes, encoded as 64 hex characters or base64')
  }
  return buf
}

export function getEncryptionKey() {
  const raw = process.env.ENCRYPTION_KEY
  if (keyCache.raw !== raw) keyCache = { raw, key: parseEncryptionKey(raw) }
  return keyCache.key
}

export function isEncrypted(value) {
  return typeof value === 'string' && value.startsWith(ENC_PREFIX)
}

export function encrypt(plaintext) {
  if (typeof plaintext !== 'string' || plaintext === '' || isEncrypted(plaintext)) return plaintext
  const key = getEncryptionKey()
  if (!key) {
    if (isProduction()) {
      throw new Error(
        'ENCRYPTION_KEY is not set: refusing to store secrets in production. Set ENCRYPTION_KEY on the API and redeploy.',
      )
    }
    if (!warnedPlaintext) {
      warnedPlaintext = true
      logger.warn('ENCRYPTION_KEY is not set: storing secrets as plaintext (dev only)')
    }
    return plaintext
  }
  const iv = crypto.randomBytes(IV_BYTES)
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv, { authTagLength: TAG_BYTES })
  const ct = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return `${ENC_PREFIX}${iv.toString('base64url')}:${tag.toString('base64url')}:${ct.toString('base64url')}`
}

export function decrypt(value) {
  if (!isEncrypted(value)) return value
  const key = getEncryptionKey()
  if (!key) throw new Error('ENCRYPTION_KEY is not set: cannot decrypt stored secret')
  const parts = value.slice(ENC_PREFIX.length).split(':')
  if (parts.length !== 3) throw new Error('Malformed encrypted value')
  const [iv, tag, ct] = parts.map((p) => Buffer.from(p, 'base64url'))
  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES || !ct.length) {
    throw new Error('Malformed encrypted value')
  }
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv, { authTagLength: TAG_BYTES })
    decipher.setAuthTag(tag)
    return Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8')
  } catch {
    throw new Error('Encrypted value failed authentication (wrong ENCRYPTION_KEY or tampered data)')
  }
}

function mapSections(doc, fieldsBySection, fn) {
  if (!doc || typeof doc !== 'object') return doc
  const out = { ...doc }
  for (const [section, fields] of Object.entries(fieldsBySection)) {
    if (!out[section] || typeof out[section] !== 'object') continue
    const next = { ...out[section] }
    for (const field of fields) fn(next, section, field)
    out[section] = next
  }
  return out
}

/**
 * Decrypt the listed secret fields of each section.
 * On failure the field is blanked (read paths), or left as ciphertext with keepOnError
 * (save paths, so an undecryptable value is preserved instead of overwritten).
 */
export function openSecretSections(doc, fieldsBySection, { keepOnError = false } = {}) {
  return mapSections(doc, fieldsBySection, (section, name, field) => {
    if (!isEncrypted(section[field])) return
    try {
      section[field] = decrypt(section[field])
    } catch (err) {
      logger.warn('Could not decrypt stored secret', { field: `${name}.${field}`, error: err.message })
      if (!keepOnError) section[field] = ''
    }
  })
}

/**
 * Encrypt the listed secret fields before a write. Without a key in production, a value
 * equal to the plaintext already stored passes through; any new secret is refused.
 */
export function sealSecretSections(update, fieldsBySection, existingRaw = null) {
  return mapSections(update, fieldsBySection, (section, name, field) => {
    const value = section[field]
    if (typeof value !== 'string' || !value || isEncrypted(value)) return
    if (!getEncryptionKey() && isProduction() && existingRaw?.[name]?.[field] === value) return
    section[field] = encrypt(value)
  })
}

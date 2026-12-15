/**
 * Platform settings stored in MongoDB (PlatformSetting), with a short in-memory cache.
 * The TTL keeps serverless instances converging after a write on another instance;
 * the instance that writes updates its own cache immediately.
 */
import { PlatformSetting } from '../models/PlatformSetting.js'
import { encrypt, decrypt } from './tokenVault.js'
import { recordAudit } from './auditLog.js'
import { logger } from './logger.js'

export const SETTING_KEYS = Object.freeze({
  BANK_DETAILS: 'billing.bankDetails',
  PLATFORM_MODULES: 'platform.modules',
  PLATFORM_SYSTEM: 'platform.system',
  PLATFORM_MAINTENANCE: 'platform.maintenance',
  PLATFORM_ROLES: 'platform.roles',
})

/** Keys whose value is encrypted at rest with tokenVault (stored as one ciphertext string). */
const SECRET_KEYS = new Set([SETTING_KEYS.BANK_DETAILS])

export const SETTINGS_CACHE_TTL_MS = 30_000

let now = () => Date.now()
const cache = new Map()

export function isSecretSetting(key) {
  return SECRET_KEYS.has(key)
}

/** Test hook: replace the clock used for cache expiry. Pass nothing to restore. */
export function setSettingsClock(fn) {
  now = typeof fn === 'function' ? fn : () => Date.now()
}

export function clearSettingsCache(key) {
  if (key) cache.delete(key)
  else cache.clear()
}

function encodeValue(key, value) {
  return isSecretSetting(key) ? encrypt(JSON.stringify(value)) : value
}

function decodeValue(key, stored) {
  if (!isSecretSetting(key)) return stored
  if (typeof stored !== 'string') throw new Error('Secret setting is not a string')
  return JSON.parse(decrypt(stored))
}

function toRecord(key, doc) {
  if (!doc) return { exists: false, value: null, updatedAt: null, updatedBy: '' }
  try {
    return {
      exists: true,
      value: decodeValue(key, doc.value),
      updatedAt: doc.updatedAt || null,
      updatedBy: doc.updatedBy || '',
    }
  } catch (err) {
    // Never log the stored value. Treat as missing so callers fall back safely.
    logger.warn('Platform setting could not be read', { key, error: err.message })
    return { exists: false, unreadable: true, value: null, updatedAt: null, updatedBy: '' }
  }
}

/**
 * Full record for a key: { exists, value, updatedAt, updatedBy }.
 * A database error returns the last cached record if any, otherwise a missing record.
 */
export async function getSettingRecord(key) {
  const hit = cache.get(key)
  if (hit && hit.expires > now()) return hit.record
  try {
    const doc = await PlatformSetting.findOne({ key }).lean()
    const record = toRecord(key, doc)
    cache.set(key, { record, expires: now() + SETTINGS_CACHE_TTL_MS })
    return record
  } catch (err) {
    logger.warn('Platform setting lookup failed', { key, error: err.message })
    if (hit) return hit.record
    return { exists: false, error: true, value: null, updatedAt: null, updatedBy: '' }
  }
}

export async function getSetting(key) {
  return (await getSettingRecord(key)).value
}

/**
 * Write a setting and audit it. `auditMeta` must hold only non-sensitive facts
 * (counts, ids); the value itself is never written to the audit log.
 */
export async function setSetting(key, value, { actor = '', auditMeta } = {}) {
  const stored = encodeValue(key, value)
  const doc = await PlatformSetting.findOneAndUpdate(
    { key },
    { $set: { value: stored, updatedBy: actor } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean()
  const record = {
    exists: true,
    value,
    updatedAt: doc?.updatedAt || new Date(),
    updatedBy: actor,
  }
  cache.set(key, { record, expires: now() + SETTINGS_CACHE_TTL_MS })
  await recordAudit({ actor, action: 'setting.update', target: key, meta: auditMeta })
  return record
}

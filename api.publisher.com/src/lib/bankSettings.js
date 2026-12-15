/**
 * Bank / wallet payment details shown on the billing page.
 * Read order: PlatformSetting (admin-edited) first, then BANK_DETAILS_JSON as a legacy
 * fallback only when no database setting exists. Never throws on read.
 */
import {
  BANK_FIELDS,
  BANK_METHOD_IDS,
  getBankDetails as getEnvBankDetails,
  normalizeBankList,
} from './plans.js'
import { SETTING_KEYS, getSettingRecord, setSetting } from './platformSettings.js'
import { logger } from './logger.js'

const MAX_LEN = {
  id: 32,
  name: 120,
  accountTitle: 120,
  accountNumber: 64,
  iban: 64,
  branch: 120,
  note: 300,
}

/**
 * Validate an admin-submitted bank list. Strict: array of objects, only known fields,
 * every field a string, id one of BANK_METHOD_IDS (no duplicates), account number required.
 * Returns { ok: true, banks } (trimmed, full shape) or { ok: false, errors }.
 */
export function validateBankDetailsInput(input) {
  if (!Array.isArray(input)) return { ok: false, errors: ['banks must be an array'] }
  if (input.length > BANK_METHOD_IDS.length) {
    return { ok: false, errors: [`At most ${BANK_METHOD_IDS.length} entries are allowed`] }
  }
  const errors = []
  const seen = new Set()
  const banks = input.map((entry, i) => {
    const at = `Entry ${i + 1}`
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      errors.push(`${at}: must be an object`)
      return null
    }
    for (const k of Object.keys(entry)) {
      if (!BANK_FIELDS.includes(k)) errors.push(`${at}: unknown field "${k.slice(0, 32)}"`)
    }
    const out = {}
    for (const k of BANK_FIELDS) {
      const v = entry[k] ?? ''
      if (typeof v !== 'string') {
        errors.push(`${at}: ${k} must be a string`)
        out[k] = ''
        continue
      }
      out[k] = v.trim()
      if (out[k].length > MAX_LEN[k]) errors.push(`${at}: ${k} is too long (max ${MAX_LEN[k]})`)
    }
    if (!BANK_METHOD_IDS.includes(out.id)) {
      errors.push(`${at}: id must be one of ${BANK_METHOD_IDS.join(', ')}`)
    } else if (seen.has(out.id)) {
      errors.push(`${at}: duplicate id "${out.id}"`)
    }
    seen.add(out.id)
    if (!out.accountNumber) errors.push(`${at}: account number is required`)
    return out
  })
  return errors.length ? { ok: false, errors } : { ok: true, banks }
}

/** { banks, source: 'database' | 'env' | 'none', updatedAt, updatedBy } */
export async function loadBankDetails() {
  try {
    const record = await getSettingRecord(SETTING_KEYS.BANK_DETAILS)
    if (record.exists) {
      return {
        banks: normalizeBankList(record.value),
        source: 'database',
        updatedAt: record.updatedAt,
        updatedBy: record.updatedBy,
      }
    }
  } catch (err) {
    logger.warn('Bank details lookup failed, using env fallback', { error: err.message })
  }
  const banks = getEnvBankDetails()
  return { banks, source: banks.length ? 'env' : 'none', updatedAt: null, updatedBy: '' }
}

/** Persist a validated list. Audit meta holds only the entry count and ids. */
export async function saveBankDetails(banks, { actor = '' } = {}) {
  return setSetting(SETTING_KEYS.BANK_DETAILS, banks, {
    actor,
    auditMeta: { entries: banks.length, ids: banks.map((b) => b.id) },
  })
}

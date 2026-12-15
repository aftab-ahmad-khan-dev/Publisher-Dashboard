/** Server-side plan definitions and feature gates. */

import { logger } from './logger.js'

export const PLAN_PRICES = {
  starter: 19.99,
  growth: 39.99,
  pro: 49.99,
}

export const PLAN_FEATURES = {
  none: [],
  starter: ['compose', 'bulk'],
  growth: ['compose', 'bulk', 'email'],
  pro: [
    'compose',
    'bulk',
    'email',
    'drafts',
    'scheduled',
    'calendar',
    'api',
    'guide',
    'admin',
    'billing',
  ],
}

/** Features unpaid users may still open (billing only). */
export const ALWAYS_ALLOWED = ['billing']

/** Payment method ids accepted by /billing/submit (mirrors PaymentSubmission.bankMethod enum). */
export const BANK_METHOD_IDS = ['jazzcash', 'ubl', 'nayapay', 'meezan']

export const BANK_FIELDS = ['id', 'name', 'accountTitle', 'accountNumber', 'iban', 'branch', 'note']

/** Coerce an array of bank objects to the served shape, dropping invalid entries. */
export function normalizeBankList(list) {
  if (!Array.isArray(list)) return []
  return list
    .filter((b) => b && typeof b === 'object')
    .map((b) =>
      Object.fromEntries(BANK_FIELDS.map((k) => [k, typeof b[k] === 'string' ? b[k].trim() : ''])),
    )
    .filter((b) => BANK_METHOD_IDS.includes(b.id) && b.accountNumber)
}

/**
 * Parse BANK_DETAILS_JSON (a JSON array of bank objects) into the shape served by
 * GET /billing/banks. Invalid input yields [] so the billing page shows its fallback.
 * Never logs the raw value: it holds account numbers.
 * Legacy source: the database setting (lib/bankSettings.js) takes precedence.
 */
export function parseBankDetails(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return []
  let list
  try {
    list = JSON.parse(raw)
  } catch {
    logger.warn('BANK_DETAILS_JSON is not valid JSON — payment details hidden')
    return []
  }
  if (!Array.isArray(list)) {
    logger.warn('BANK_DETAILS_JSON must be a JSON array — payment details hidden')
    return []
  }
  const banks = normalizeBankList(list)
  if (banks.length !== list.length) {
    logger.warn('BANK_DETAILS_JSON: skipped invalid entries', {
      skipped: list.length - banks.length,
    })
  }
  return banks
}

let bankCache = { raw: undefined, banks: [] }

/**
 * Legacy bank details from env, re-parsed only when BANK_DETAILS_JSON changes.
 * Request paths should call loadBankDetails() in lib/bankSettings.js (database first).
 */
export function getBankDetails(raw = process.env.BANK_DETAILS_JSON) {
  if (raw !== bankCache.raw) bankCache = { raw, banks: parseBankDetails(raw) }
  return bankCache.banks
}

export function planAllows(plan, feature) {
  if (ALWAYS_ALLOWED.includes(feature)) return true
  const allowed = PLAN_FEATURES[plan] || PLAN_FEATURES.none
  if (plan === 'pro') return true
  return allowed.includes(feature)
}

export function effectivePlan({ plan, status, isAdmin }) {
  if (isAdmin) return 'pro'
  if (status === 'active' && plan && plan !== 'none') return plan
  return 'none'
}

/**
 * Max social accounts a workspace may connect through Zernio (we pay Zernio per account).
 * TODO(owner decision): confirm these numbers before launch.
 */
export const ZERNIO_ACCOUNT_LIMITS = {
  none: 0,
  starter: 3,
  growth: 8,
  pro: 20,
}

export function zernioAccountLimit(plan) {
  return ZERNIO_ACCOUNT_LIMITS[plan] ?? 0
}

/**
 * Monthly AI credits per plan (handoff section 10). Reset each period, no rollover.
 * One credit is about one cent of real AI cost. Costs per action live in lib/credits.js.
 */
export const AI_CREDIT_ALLOWANCES = {
  none: 0,
  starter: 250,
  growth: 800,
  pro: 1800,
}

export function aiCreditAllowance(plan) {
  return AI_CREDIT_ALLOWANCES[plan] ?? 0
}

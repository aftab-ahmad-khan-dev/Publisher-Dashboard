#!/usr/bin/env node
/**
 * Copy BANK_DETAILS_JSON (legacy env) into the PlatformSetting database record, once.
 * Prints counts and ids only, never account numbers.
 *
 *   node scripts/seed-bank-details.js                    # dry run (default)
 *   node scripts/seed-bank-details.js --apply            # write if no database record exists
 *   node scripts/seed-bank-details.js --apply --force    # overwrite an existing database record
 *
 * Needs DATABASE and BANK_DETAILS_JSON. ENCRYPTION_KEY is required in production
 * (bank details are encrypted at rest).
 */
import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDb } from '../src/db.js'
import { parseBankDetails } from '../src/lib/plans.js'
import { validateBankDetailsInput, saveBankDetails } from '../src/lib/bankSettings.js'
import { SETTING_KEYS, getSettingRecord } from '../src/lib/platformSettings.js'

const args = new Set(process.argv.slice(2))
const apply = args.has('--apply')
const force = args.has('--force')

async function main() {
  const banks = parseBankDetails(process.env.BANK_DETAILS_JSON)
  if (!banks.length) {
    console.error('BANK_DETAILS_JSON is unset, invalid, or has no usable entries. Nothing to seed.')
    process.exitCode = 1
    return
  }
  const checked = validateBankDetailsInput(banks)
  if (!checked.ok) {
    console.error(`BANK_DETAILS_JSON failed validation: ${checked.errors.join('; ')}`)
    process.exitCode = 1
    return
  }

  await connectDb()
  const existing = await getSettingRecord(SETTING_KEYS.BANK_DETAILS)
  console.log(`Env entries: ${checked.banks.length} (${checked.banks.map((b) => b.id).join(', ')})`)
  console.log(`Database record: ${existing.exists ? 'present' : existing.unreadable ? 'unreadable' : 'none'}`)

  if ((existing.exists || existing.unreadable) && !force) {
    console.log('Skipped: a database record already exists (pass --force to overwrite).')
    return
  }
  if (!apply) {
    console.log('Dry run: pass --apply to write.')
    return
  }
  await saveBankDetails(checked.banks, { actor: 'script:seed-bank-details' })
  console.log(`Written: ${checked.banks.length} entries to ${SETTING_KEYS.BANK_DETAILS}.`)
}

main()
  .catch((err) => {
    console.error('Failed:', err.message)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect().catch(() => {}))

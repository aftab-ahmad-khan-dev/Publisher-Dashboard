#!/usr/bin/env node
/**
 * Encrypt plaintext secrets already stored in ApiConfig (idempotent).
 * Prints counts only, never values.
 *
 *   node scripts/encrypt-existing-tokens.js            # dry run (default): report counts
 *   node scripts/encrypt-existing-tokens.js --apply    # encrypt plaintext secrets in place
 *   node scripts/encrypt-existing-tokens.js --decrypt          # rollback dry run
 *   node scripts/encrypt-existing-tokens.js --decrypt --apply  # rollback: write plaintext back
 *
 * Needs DATABASE and ENCRYPTION_KEY (32 bytes, hex or base64) in the environment.
 */
import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDb } from '../src/db.js'
import { ApiConfig } from '../src/models/ApiConfig.js'
import { API_CONFIG_SECRET_FIELDS } from '../src/lib/configStore.js'
import { encrypt, decrypt, isEncrypted, getEncryptionKey } from '../src/lib/tokenVault.js'

const args = new Set(process.argv.slice(2))
const apply = args.has('--apply')
const reverse = args.has('--decrypt')

async function main() {
  if (!getEncryptionKey()) {
    console.error('ENCRYPTION_KEY is not set. Aborting.')
    process.exitCode = 1
    return
  }

  await connectDb()
  const counts = { docs: 0, docsToUpdate: 0, plaintext: 0, encrypted: 0, changed: 0, failed: 0 }
  const docs = await ApiConfig.find({}).lean()

  for (const doc of docs) {
    counts.docs += 1
    const $set = {}
    for (const [section, fields] of Object.entries(API_CONFIG_SECRET_FIELDS)) {
      for (const field of fields) {
        const value = doc[section]?.[field]
        if (typeof value !== 'string' || !value) continue
        if (isEncrypted(value)) counts.encrypted += 1
        else counts.plaintext += 1

        try {
          if (!reverse && !isEncrypted(value)) $set[`${section}.${field}`] = encrypt(value)
          if (reverse && isEncrypted(value)) $set[`${section}.${field}`] = decrypt(value)
        } catch {
          counts.failed += 1
        }
      }
    }
    const n = Object.keys($set).length
    if (!n) continue
    counts.docsToUpdate += 1
    counts.changed += n
    if (apply) await ApiConfig.updateOne({ _id: doc._id }, { $set }, { timestamps: false })
  }

  const mode = `${reverse ? 'decrypt' : 'encrypt'}${apply ? '' : ' (dry run, pass --apply to write)'}`
  console.log(`Mode: ${mode}`)
  console.log(
    `Documents: ${counts.docs}, to update: ${counts.docsToUpdate}, ` +
      `fields plaintext: ${counts.plaintext}, already encrypted: ${counts.encrypted}, ` +
      `${apply ? 'written' : 'would change'}: ${counts.changed}, failed: ${counts.failed}`,
  )
  if (counts.failed) process.exitCode = 1
}

main()
  .catch((err) => {
    console.error('Failed:', err.message)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect().catch(() => {}))

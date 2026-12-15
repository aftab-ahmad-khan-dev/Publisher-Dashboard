import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { getBankDetails, parseBankDetails, BANK_METHOD_IDS } from '../src/lib/plans.js'

const FAKE = [
  {
    id: 'ubl',
    name: 'Example Bank',
    accountTitle: 'Account Holder',
    accountNumber: '0000000000000',
    iban: 'PK00XXXX0000000000000000',
    branch: 'Main Branch',
    note: 'Placeholder',
  },
  {
    id: 'jazzcash',
    name: 'Example Wallet',
    accountTitle: 'Account Holder',
    accountNumber: '+00-0000000000',
    iban: '',
    branch: '',
    note: '',
  },
]

let saved

beforeEach(() => {
  saved = process.env.BANK_DETAILS_JSON
})

afterEach(() => {
  if (saved === undefined) delete process.env.BANK_DETAILS_JSON
  else process.env.BANK_DETAILS_JSON = saved
})

test('unset or empty env yields an empty list', () => {
  delete process.env.BANK_DETAILS_JSON
  assert.deepEqual(getBankDetails(), [])
  assert.deepEqual(parseBankDetails(''), [])
  assert.deepEqual(parseBankDetails('   '), [])
  assert.deepEqual(parseBankDetails(undefined), [])
})

test('valid JSON keeps the exact shape the web client consumes', () => {
  process.env.BANK_DETAILS_JSON = JSON.stringify(FAKE)
  assert.deepEqual(getBankDetails(), FAKE)
})

test('missing optional fields become empty strings', () => {
  const banks = parseBankDetails(JSON.stringify([{ id: 'meezan', accountNumber: '123' }]))
  assert.deepEqual(banks, [
    { id: 'meezan', name: '', accountTitle: '', accountNumber: '123', iban: '', branch: '', note: '' },
  ])
})

test('invalid JSON or non-array yields an empty list without throwing', () => {
  assert.deepEqual(parseBankDetails('{not json'), [])
  assert.deepEqual(parseBankDetails('{"id":"ubl"}'), [])
  assert.deepEqual(parseBankDetails('null'), [])
})

test('entries with unknown ids, missing or numeric account numbers are dropped', () => {
  const banks = parseBankDetails(
    JSON.stringify([
      { id: 'unknown', accountNumber: '1' },
      { id: 'ubl' },
      { id: 'nayapay', accountNumber: 123 },
      null,
      { ...FAKE[0], extra: 'ignored' },
    ]),
  )
  assert.deepEqual(banks, [FAKE[0]])
})

test('every served id is accepted by /billing/submit', () => {
  process.env.BANK_DETAILS_JSON = JSON.stringify(FAKE)
  for (const bank of getBankDetails()) assert.ok(BANK_METHOD_IDS.includes(bank.id))
})

test('re-parses when the env value changes', () => {
  process.env.BANK_DETAILS_JSON = JSON.stringify(FAKE)
  assert.equal(getBankDetails().length, 2)
  process.env.BANK_DETAILS_JSON = ''
  assert.deepEqual(getBankDetails(), [])
})

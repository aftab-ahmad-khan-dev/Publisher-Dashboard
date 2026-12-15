import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { fetchBankSettings, saveBankSettings } from '../../lib/adminApi'
import { showToast } from '../../lib/toast'
import { FOCUS_RING, formatWhen } from './adminUi'

const METHOD_LABELS = { jazzcash: 'JazzCash', ubl: 'UBL', nayapay: 'NayaPay', meezan: 'Meezan Bank' }

/** Mirrors server limits in api lib/bankSettings.js. */
const FIELDS = [
  { key: 'name', label: 'Display name', max: 120, placeholder: 'e.g. Meezan Bank' },
  { key: 'accountTitle', label: 'Account title', max: 120 },
  { key: 'accountNumber', label: 'Account / wallet number', max: 64, required: true },
  { key: 'iban', label: 'IBAN', max: 64 },
  { key: 'branch', label: 'Branch', max: 120 },
  { key: 'note', label: 'Note shown to customers', max: 300 },
]

const EMPTY = { id: '', name: '', accountTitle: '', accountNumber: '', iban: '', branch: '', note: '' }

const SOURCE_TEXT = {
  database: 'Saved in the database',
  env: 'Loaded from the legacy BANK_DETAILS_JSON env var. Save once to store it in the database.',
  none: 'Not configured. Customers see "payment details unavailable" on Billing.',
}

function validate(banks, allowedIds) {
  const errors = banks.map(() => ({}))
  const seen = new Set()
  banks.forEach((b, i) => {
    if (!allowedIds.includes(b.id)) errors[i].id = 'Choose a payment method'
    else if (seen.has(b.id)) errors[i].id = 'This method is already listed'
    seen.add(b.id)
    if (!b.accountNumber.trim()) errors[i].accountNumber = 'Account number is required'
    for (const f of FIELDS) {
      if (b[f.key].trim().length > f.max) errors[i][f.key] = `Max ${f.max} characters`
    }
  })
  return { errors, valid: errors.every((e) => Object.keys(e).length === 0) }
}

function BankEntry({ bank, index, errors, usedIds, allowedIds, onChange, onRemove }) {
  const uid = useId()
  const idFor = (key) => `${uid}-${key}`
  return (
    <fieldset className="saas-content-card p-4">
      <legend className="sr-only">Payment method {index + 1}</legend>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-[12rem] flex-1">
          <label htmlFor={idFor('id')} className="field-label">
            Payment method
          </label>
          <select
            id={idFor('id')}
            value={bank.id}
            onChange={(e) => onChange({ ...bank, id: e.target.value })}
            className="saas-select"
            aria-invalid={Boolean(errors.id)}
            aria-describedby={errors.id ? idFor('id-err') : undefined}
          >
            <option value="">Select…</option>
            {allowedIds.map((id) => (
              <option key={id} value={id} disabled={id !== bank.id && usedIds.has(id)}>
                {METHOD_LABELS[id] || id}
              </option>
            ))}
          </select>
          {errors.id && (
            <p id={idFor('id-err')} className="mt-1 text-xs text-[#6d0808]">
              {errors.id}
            </p>
          )}
        </div>
        <button type="button" onClick={onRemove} className={`btn-danger px-3 py-1.5 text-xs ${FOCUS_RING}`}>
          Remove
        </button>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <div key={f.key} className={f.key === 'note' ? 'sm:col-span-2' : ''}>
            <label htmlFor={idFor(f.key)} className="field-label">
              {f.label}
              {f.required ? <span aria-hidden="true"> *</span> : null}
            </label>
            <input
              id={idFor(f.key)}
              type="text"
              value={bank[f.key]}
              maxLength={f.max}
              required={f.required}
              placeholder={f.placeholder}
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => onChange({ ...bank, [f.key]: e.target.value })}
              className="saas-input"
              aria-invalid={Boolean(errors[f.key])}
              aria-describedby={errors[f.key] ? idFor(`${f.key}-err`) : undefined}
            />
            {errors[f.key] && (
              <p id={idFor(`${f.key}-err`)} className="mt-1 text-xs text-[#6d0808]">
                {errors[f.key]}
              </p>
            )}
          </div>
        ))}
      </div>
    </fieldset>
  )
}

/** Admin editor for the bank / wallet details shown on the Billing page. */
export default function BankDetailsEditor({ onSaved }) {
  const [allowedIds, setAllowedIds] = useState([])
  const [saved, setSaved] = useState({ banks: [], source: 'none', updatedAt: null, updatedBy: '' })
  const [draft, setDraft] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [serverErrors, setServerErrors] = useState([])

  const apply = (res) => {
    setAllowedIds(res.allowedIds || [])
    setSaved({ banks: res.banks || [], source: res.source, updatedAt: res.updatedAt, updatedBy: res.updatedBy })
    setDraft((res.banks || []).map((b) => ({ ...EMPTY, ...b })))
    setServerErrors([])
  }

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      apply(await fetchBankSettings())
    } catch (err) {
      setLoadError(err.message || 'Could not load bank details')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const { errors, valid } = useMemo(() => validate(draft, allowedIds), [draft, allowedIds])
  const changed = JSON.stringify(draft) !== JSON.stringify(saved.banks.map((b) => ({ ...EMPTY, ...b })))
  const needsSave = changed || saved.source !== 'database'
  const usedIds = new Set(draft.map((b) => b.id).filter(Boolean))
  const canAdd = draft.length < allowedIds.length

  const onSave = async () => {
    if (!valid || saving) return
    setSaving(true)
    setServerErrors([])
    try {
      const banks = draft.map((b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.trim()])))
      apply(await saveBankSettings(banks))
      showToast('Bank details saved')
      onSaved?.()
    } catch (err) {
      setServerErrors([err.message || 'Save failed'])
      showToast(err.message || 'Save failed', 'error')
    } finally {
      setSaving(false)
    }
  }

  const addEntry = () => {
    const nextId = allowedIds.find((id) => !usedIds.has(id)) || ''
    setDraft((d) => [...d, { ...EMPTY, id: nextId, name: METHOD_LABELS[nextId] || '' }])
  }

  if (loading) return <div className="saas-content-card h-48 animate-pulse" aria-busy="true" />
  if (loadError) {
    return (
      <div className="saas-content-card p-6 text-center" role="alert">
        <p className="font-medium text-slate-800">Could not load bank details</p>
        <p className="mt-1 text-xs text-[#3a2424]">{loadError}</p>
        <button type="button" onClick={load} className={`btn-secondary mt-4 px-3 py-1.5 text-xs ${FOCUS_RING}`}>
          Retry
        </button>
      </div>
    )
  }

  const statusText = needsSave
    ? saved.source === 'database'
      ? 'Unsaved changes'
      : SOURCE_TEXT[saved.source]
    : `All changes saved${saved.updatedAt ? ` · ${formatWhen(saved.updatedAt)}` : ''}${saved.updatedBy ? ` by ${saved.updatedBy}` : ''}`

  return (
    <section aria-labelledby="bank-details-heading" className="space-y-4">
      <div className="saas-content-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 id="bank-details-heading" className="font-display text-base font-semibold text-[#2D0000]">
            Bank and wallet details
          </h2>
          <p className="mt-0.5 text-xs text-[#3a2424]">
            Shown to customers on the Billing page when they pay for a plan.
          </p>
          <p
            className={`mt-2 text-xs font-medium ${needsSave ? 'text-amber-700' : 'text-[#5a6b52]'}`}
            role="status"
            aria-live="polite"
          >
            {statusText}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setDraft(saved.banks.map((b) => ({ ...EMPTY, ...b })))
              setServerErrors([])
            }}
            disabled={saving || !changed}
            className={`btn-secondary px-3 py-1.5 text-xs disabled:opacity-50 ${FOCUS_RING}`}
          >
            Discard changes
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={!needsSave || !valid || saving}
            className={`btn-primary px-4 py-1.5 text-xs ${FOCUS_RING}`}
          >
            {saving ? 'Saving…' : 'Save bank details'}
          </button>
        </div>
      </div>

      {serverErrors.length > 0 && (
        <div className="saas-content-card border border-[#6d0808]/30 p-3 text-xs text-[#6d0808]" role="alert">
          {serverErrors.join('; ')}
        </div>
      )}

      {draft.length === 0 ? (
        <p className="saas-content-card p-4 text-sm text-slate-600">
          No payment methods listed. Add at least one so customers can pay.
        </p>
      ) : (
        draft.map((bank, i) => (
          <BankEntry
            key={i}
            bank={bank}
            index={i}
            errors={errors[i] || {}}
            usedIds={usedIds}
            allowedIds={allowedIds}
            onChange={(next) => setDraft((d) => d.map((b, j) => (j === i ? next : b)))}
            onRemove={() => setDraft((d) => d.filter((_, j) => j !== i))}
          />
        ))
      )}

      <button
        type="button"
        onClick={addEntry}
        disabled={!canAdd}
        className={`btn-secondary px-3 py-1.5 text-xs disabled:opacity-50 ${FOCUS_RING}`}
      >
        Add payment method
      </button>
      {!canAdd && (
        <p className="text-xs text-[#3a2424]">All supported methods ({allowedIds.length}) are listed.</p>
      )}
    </section>
  )
}

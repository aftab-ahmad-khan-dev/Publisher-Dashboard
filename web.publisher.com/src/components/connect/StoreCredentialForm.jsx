import { forwardRef, useState } from 'react'
import { FOCUS_RING } from './connectUi'
import { saveStoreCredentials } from '../../lib/marketplaceApi'
import { showToast } from '../../lib/toast'

/**
 * Inline Connect form for a marketplace store (Whop, Etsy, Gumroad, eBay).
 * Field schemas come from GET /api/connect/channels (or /marketplace/stores).
 */
const StoreCredentialForm = forwardRef(function StoreCredentialForm({ channel, idPrefix, onChanged }, ref) {
  const fields = channel.fields || []
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.key, ''])))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const setField = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await saveStoreCredentials(channel.id, values)
      showToast(`${channel.label} is connected.`)
      onChanged?.()
    } catch (err) {
      setError(err.message || 'Could not save credentials.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      ref={ref}
      id={idPrefix}
      onSubmit={submit}
      className="mt-3 space-y-2.5 border-t border-[#757D6F]/15 pt-3"
    >
      {fields.map((field) => (
        <div key={field.key} className={field.wide ? 'sm:col-span-2' : ''}>
          <label htmlFor={`${idPrefix}-${field.key}`} className="mb-1 block text-[11px] font-semibold text-[#2e2a28]">
            {field.label}
            {!field.required ? <span className="font-normal text-[#3a2424]"> (optional)</span> : null}
          </label>
          <input
            id={`${idPrefix}-${field.key}`}
            type={field.secret ? 'password' : 'text'}
            autoComplete="off"
            required={field.required}
            minLength={field.secret ? 8 : undefined}
            className={`w-full rounded-[4px] border border-[#757D6F]/35 bg-white px-3 py-2 text-sm text-[#1a1a1a] placeholder:text-[#8a9187] ${FOCUS_RING}`}
            placeholder={field.placeholder || ''}
            value={values[field.key] || ''}
            onChange={setField(field.key)}
          />
        </div>
      ))}
      {error ? (
        <p role="alert" className="text-[12px] font-semibold text-[#6d0808]">
          {error}
        </p>
      ) : null}
      <button type="submit" className={`btn-primary !rounded-full !px-4 !py-1.5 text-[13px] ${FOCUS_RING}`} disabled={busy}>
        {busy ? 'Connecting…' : 'Save and connect'}
      </button>
    </form>
  )
})

export default StoreCredentialForm

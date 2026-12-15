import { forwardRef, useEffect, useState } from 'react'
import { useAppData } from '../../contexts/AppDataContext'
import { Field, SecretField } from '../integrations/CredentialFields'
import { FOCUS_RING } from './connectUi'

/**
 * Inline save and test form for one ApiConfig section, reusing the API Config page's
 * fields and AppDataContext save and test logic (PUT /api/config/:section and
 * POST /api/connections/:section/test). Secrets show only as has* placeholders.
 */
const META_FIELDS = [
  { key: 'appId', label: 'App ID', placeholder: 'Meta App ID', help: 'https://developers.facebook.com/apps' },
  { key: 'appSecret', label: 'App Secret', secret: 'hasAppSecret', help: 'https://developers.facebook.com/apps' },
  {
    key: 'pageToken',
    label: 'Page Token',
    secret: 'hasPageToken',
    wide: true,
    help: 'https://developers.facebook.com/tools/explorer',
  },
]

export const FORM_FIELDS = {
  meta: META_FIELDS,
  threads: [
    {
      key: 'accessToken',
      label: 'Access Token',
      secret: 'hasAccessToken',
      wide: true,
      help: 'https://developers.facebook.com/docs/threads',
    },
    { key: 'userId', label: 'Threads User ID', placeholder: 'Filled in by Test connection', wide: true },
  ],
  pinterest: [
    { key: 'accessToken', label: 'Access Token', secret: 'hasAccessToken', help: 'https://developers.pinterest.com/apps/' },
    { key: 'boardId', label: 'Board ID', placeholder: 'Long number in the board URL', help: 'https://www.pinterest.com/' },
  ],
  quora: [
    { key: 'profileUrl', label: 'Profile URL', placeholder: 'https://www.quora.com/profile/Your-Name', wide: true },
    { key: 'defaultTopic', label: 'Default topic (optional)', placeholder: 'e.g. Marketing', wide: true },
  ],
  reddit: [{ key: 'subreddit', label: 'Subreddit', placeholder: 'yourcommunity (no r/)', wide: true }],
}

const SAVE_FN = {
  meta: 'saveMetaConfig',
  threads: 'saveThreadsConfig',
  pinterest: 'savePinterestConfig',
  quora: 'saveQuoraConfig',
  reddit: 'saveRedditConfig',
}

/** Patch that removes the stored token, so the channel stops publishing. */
export const CLEAR_PATCH = {
  meta: { pageToken: '__CLEAR__' },
  threads: { accessToken: '__CLEAR__' },
  pinterest: { accessToken: '__CLEAR__' },
  quora: { profileUrl: '' },
}

/** Remove the stored token for a paste-token section. `ctx` is useAppData(). */
export function clearSection(ctx, section) {
  const patch = CLEAR_PATCH[section]
  if (!patch) return Promise.resolve()
  return ctx[SAVE_FN[section]]({ ...(ctx.apiConfig?.[section] || {}), ...patch })
}

/** The ref lands on the form wrapper; the card focuses its first input on Set up. */
const CredentialForm = forwardRef(function CredentialForm({ section, idPrefix, onChanged }, ref) {
  const ctx = useAppData()
  const stored = ctx.apiConfig?.[section]
  const [form, setForm] = useState(stored || {})
  const [busy, setBusy] = useState(null)
  const [result, setResult] = useState(null)

  useEffect(() => {
    setForm(stored || {})
  }, [stored])

  const fields = FORM_FIELDS[section] || []
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  const save = async () => {
    setBusy('save')
    setResult(null)
    try {
      await ctx[SAVE_FN[section]](form)
      setResult({ ok: true, text: 'Saved.' })
      onChanged?.()
    } catch (err) {
      setResult({ ok: false, text: err?.message || 'Could not save. Please try again.' })
    } finally {
      setBusy(null)
    }
  }

  const test = async () => {
    setBusy('test')
    setResult(null)
    try {
      const out = await ctx.testPlatformConnection(section, { ...ctx.apiConfig, [section]: form }, { quiet: true })
      const ok = out?.ok !== false && !out?.needsToken
      setResult({
        ok,
        text: ok
          ? out?.message || 'Connection works and is saved.'
          : out?.error || out?.message || 'The test did not pass. Check the values and try again.',
      })
      if (out?.ok !== false) onChanged?.()
    } catch (err) {
      setResult({ ok: false, text: err?.message || 'The test did not pass. Please try again.' })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div ref={ref} className="mt-3 rounded-[4px] border border-[#757D6F]/20 bg-white p-3">
      <div className="grid gap-2.5 sm:grid-cols-2">
        {fields.map((f) => {
          const common = {
            id: `${idPrefix}-${f.key}`,
            label: f.label,
            value: form?.[f.key] || '',
            onChange: (v) => set(f.key, v),
            help: f.help,
            className: f.wide ? 'sm:col-span-2' : '',
          }
          return f.secret ? (
            <SecretField key={f.key} {...common} hasStored={Boolean(stored?.[f.secret])} />
          ) : (
            <Field key={f.key} {...common} placeholder={f.placeholder} />
          )
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={test}
          disabled={Boolean(busy)}
          className={`btn-primary !rounded-full !px-3.5 !py-1.5 text-xs ${FOCUS_RING}`}
        >
          {busy === 'test' ? 'Testing…' : 'Test connection'}
        </button>
        <button
          type="button"
          onClick={save}
          disabled={Boolean(busy)}
          className={`btn-secondary !rounded-full !px-3.5 !py-1.5 text-xs ${FOCUS_RING}`}
        >
          {busy === 'save' ? 'Saving…' : 'Save'}
        </button>
      </div>

      <div role="status" aria-live="polite">
        {result ? (
          <p
            className={`mt-2.5 rounded-[4px] border px-2.5 py-1.5 text-[12px] leading-relaxed ${
              result.ok ? 'border-[#6d0808]/20 bg-[#6d0808]/[0.05] text-[#6d0808]' : 'border-rose-200 bg-rose-50 text-rose-700'
            }`}
          >
            {result.ok ? 'Done. ' : 'Not working yet. '}
            {result.text}
          </p>
        ) : null}
      </div>
    </div>
  )
})

export default CredentialForm

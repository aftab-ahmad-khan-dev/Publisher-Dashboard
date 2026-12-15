import { useCallback, useEffect, useMemo, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import PageShell, { PageScroll, PageBody, KpiRow, KpiCard, ContentCard, SectionTitle } from '../../components/PageShell'
import AdminSaveBar from '../../components/admin/AdminSaveBar'
import { fetchAdminSystem, saveAdminSystem } from '../../lib/adminApi'
import { showToast } from '../../lib/toast'
import { NavGlyph } from '../../lib/navIcons'
import { FOCUS_RING, formatWhen } from '../../components/admin/adminUi'

const EMPTY = {
  platformName: '',
  supportEmail: '',
  billingEmail: '',
  publicUrl: '',
  timezone: 'Asia/Karachi',
  notes: '',
}

const FIELDS = [
  { key: 'platformName', label: 'Platform name', placeholder: 'Publisher Suite' },
  { key: 'supportEmail', label: 'Support email', placeholder: 'support@example.com' },
  { key: 'billingEmail', label: 'Billing email', placeholder: 'billing@example.com' },
  { key: 'publicUrl', label: 'Public web URL', placeholder: 'https://app.example.com' },
  { key: 'timezone', label: 'Default timezone', placeholder: 'Asia/Karachi' },
]

export default function AdminSystemPage() {
  const [saved, setSaved] = useState(EMPTY)
  const [draft, setDraft] = useState(EMPTY)
  const [meta, setMeta] = useState({ source: 'default', updatedAt: null, updatedBy: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetchAdminSystem()
      const value = { ...EMPTY, ...(res.value || {}) }
      setSaved(value)
      setDraft(value)
      setMeta({ source: res.source || 'default', updatedAt: res.updatedAt, updatedBy: res.updatedBy || '' })
    } catch (err) {
      setError(err.message || 'Could not load system settings')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved])

  const onSave = async () => {
    setSaving(true)
    try {
      const res = await saveAdminSystem(draft)
      const value = { ...EMPTY, ...(res.value || draft) }
      setSaved(value)
      setDraft(value)
      setMeta({ source: 'database', updatedAt: res.updatedAt, updatedBy: res.updatedBy || '' })
      showToast('System settings saved')
    } catch (err) {
      showToast(err.message || 'Save failed', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <PageShell>
      <PageHeader
        eyebrow="Security"
        title="System Settings"
        subtitle="Platform identity, support contacts, and operational defaults"
        icon={<NavGlyph name="guide" className="h-4 w-4" />}
      />
      <KpiRow className="design-kpi-row--5 mb-3 shrink-0">
        <KpiCard label="Platform" value={draft.platformName || '-'} tone="accent" />
        <KpiCard label="Timezone" value={draft.timezone || '-'} />
        <KpiCard label="Source" value={loading ? '…' : meta.source === 'database' ? 'Database' : 'Defaults'} />
        <KpiCard label="Updated" value={loading ? '…' : formatWhen(meta.updatedAt)} />
        <KpiCard label="By" value={meta.updatedBy || '-'} tone="soft" />
      </KpiRow>
      <PageBody className="flex min-h-0 flex-col">
        <PageScroll className="space-y-3 pb-6">
          {error ? (
            <div className="saas-content-card p-4 text-sm text-[#6d0808]" role="alert">
              {error}
            </div>
          ) : null}
          <AdminSaveBar
            dirty={dirty}
            saving={saving}
            onSave={onSave}
            onDiscard={() => setDraft(saved)}
            status={dirty ? 'Unsaved system settings' : 'System settings saved'}
          />
          <ContentCard>
            <SectionTitle title="General" description="Shown in admin communications and documentation" />
            {loading ? (
              <div className="mt-3 h-48 animate-pulse rounded-xl bg-[#eeead7]/60" aria-busy="true" />
            ) : (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {FIELDS.map((f) => (
                  <label key={f.key} className="block">
                    <span className="field-label">{f.label}</span>
                    <input
                      value={draft[f.key] || ''}
                      onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))}
                      placeholder={f.placeholder}
                      className={`saas-input mt-1 w-full ${FOCUS_RING}`}
                    />
                  </label>
                ))}
                <label className="block sm:col-span-2">
                  <span className="field-label">Internal notes</span>
                  <textarea
                    value={draft.notes || ''}
                    onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
                    rows={3}
                    className={`saas-input mt-1 w-full resize-none ${FOCUS_RING}`}
                    placeholder="Operator notes (not shown to customers)"
                  />
                </label>
              </div>
            )}
          </ContentCard>
        </PageScroll>
      </PageBody>
    </PageShell>
  )
}

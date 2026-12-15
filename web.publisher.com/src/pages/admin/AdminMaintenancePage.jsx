import { useCallback, useEffect, useMemo, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import PageShell, { PageScroll, PageBody, KpiRow, KpiCard, ContentCard, SectionTitle, StatusPill } from '../../components/PageShell'
import ToggleSwitch from '../../components/ToggleSwitch'
import AdminSaveBar from '../../components/admin/AdminSaveBar'
import { fetchAdminMaintenance, saveAdminMaintenance } from '../../lib/adminApi'
import { showToast } from '../../lib/toast'
import { NavGlyph } from '../../lib/navIcons'
import { FOCUS_RING, formatWhen } from '../../components/admin/adminUi'

const EMPTY = {
  enabled: false,
  message: '',
  allowAdmin: true,
  estimatedEnd: '',
}

export default function AdminMaintenancePage() {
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
      const res = await fetchAdminMaintenance()
      const value = { ...EMPTY, ...(res.value || {}) }
      setSaved(value)
      setDraft(value)
      setMeta({ source: res.source || 'default', updatedAt: res.updatedAt, updatedBy: res.updatedBy || '' })
    } catch (err) {
      setError(err.message || 'Could not load maintenance settings')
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
      const res = await saveAdminMaintenance(draft)
      const value = { ...EMPTY, ...(res.value || draft) }
      setSaved(value)
      setDraft(value)
      setMeta({ source: 'database', updatedAt: res.updatedAt, updatedBy: res.updatedBy || '' })
      showToast(value.enabled ? 'Maintenance mode enabled' : 'Maintenance settings saved')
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
        title="Maintenance"
        subtitle="Pause customer access while you run upgrades or database work"
        icon={<NavGlyph name="scheduled" className="h-4 w-4" />}
      />
      <KpiRow className="design-kpi-row--5 mb-3 shrink-0">
        <KpiCard
          label="Status"
          value={draft.enabled ? 'Enabled' : 'Disabled'}
          tone={draft.enabled ? 'accent' : 'soft'}
        />
        <KpiCard label="Admin bypass" value={draft.allowAdmin ? 'Allowed' : 'Blocked'} />
        <KpiCard label="Source" value={loading ? '…' : meta.source === 'database' ? 'Database' : 'Defaults'} />
        <KpiCard label="Updated" value={loading ? '…' : formatWhen(meta.updatedAt)} />
        <KpiCard label="ETA" value={draft.estimatedEnd || '-'} />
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
            status={
              dirty
                ? 'Unsaved maintenance changes'
                : draft.enabled
                  ? 'Maintenance mode is ON'
                  : 'Maintenance mode is OFF'
            }
          />
          <ContentCard>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <SectionTitle
                title="Maintenance mode"
                description="When enabled, workspaces should show the message below (enforcement can be wired next)"
              />
              <StatusPill tone={draft.enabled ? 'warn' : 'success'}>
                {draft.enabled ? 'Enabled' : 'Disabled'}
              </StatusPill>
            </div>
            {loading ? (
              <div className="mt-3 h-40 animate-pulse rounded-xl bg-[#eeead7]/60" aria-busy="true" />
            ) : (
              <div className="mt-4 space-y-4">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#757D6F]/15 bg-white px-3 py-3">
                  <div>
                    <p className="text-sm font-bold text-[#2D0000]">Enable maintenance</p>
                    <p className="text-xs text-[#3a2424]">Flag stored in platform settings and audited</p>
                  </div>
                  <ToggleSwitch
                    checked={Boolean(draft.enabled)}
                    onChange={(on) => setDraft((d) => ({ ...d, enabled: on }))}
                    size="sm"
                  />
                </div>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#757D6F]/15 bg-white px-3 py-3">
                  <div>
                    <p className="text-sm font-bold text-[#2D0000]">Allow Admin Panel</p>
                    <p className="text-xs text-[#3a2424]">Keep /admin-login available during maintenance</p>
                  </div>
                  <ToggleSwitch
                    checked={Boolean(draft.allowAdmin)}
                    onChange={(on) => setDraft((d) => ({ ...d, allowAdmin: on }))}
                    size="sm"
                  />
                </div>
                <label className="block">
                  <span className="field-label">Customer message</span>
                  <textarea
                    value={draft.message || ''}
                    onChange={(e) => setDraft((d) => ({ ...d, message: e.target.value }))}
                    rows={3}
                    className={`saas-input mt-1 w-full resize-none ${FOCUS_RING}`}
                  />
                </label>
                <label className="block max-w-sm">
                  <span className="field-label">Estimated end (optional)</span>
                  <input
                    type="datetime-local"
                    value={draft.estimatedEnd || ''}
                    onChange={(e) => setDraft((d) => ({ ...d, estimatedEnd: e.target.value }))}
                    className={`saas-input mt-1 w-full ${FOCUS_RING}`}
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

import { useCallback, useEffect, useMemo, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import PageShell, { PageScroll, PageBody, KpiRow, KpiCard, ContentCard, SectionTitle } from '../../components/PageShell'
import ToggleSwitch from '../../components/ToggleSwitch'
import AdminSaveBar from '../../components/admin/AdminSaveBar'
import { fetchAdminModules, saveAdminModules } from '../../lib/adminApi'
import { showToast } from '../../lib/toast'
import { NavGlyph } from '../../lib/navIcons'
import { formatWhen } from '../../components/admin/adminUi'

export default function AdminModulesPage() {
  const [defs, setDefs] = useState([])
  const [saved, setSaved] = useState({})
  const [draft, setDraft] = useState({})
  const [meta, setMeta] = useState({ source: 'default', updatedAt: null, updatedBy: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetchAdminModules()
      const value = res.value || {}
      setDefs(res.defs || [])
      setSaved(value)
      setDraft(value)
      setMeta({ source: res.source || 'default', updatedAt: res.updatedAt, updatedBy: res.updatedBy || '' })
    } catch (err) {
      setError(err.message || 'Could not load modules')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved])
  const enabledCount = Object.values(draft).filter(Boolean).length

  const onSave = async () => {
    setSaving(true)
    try {
      const res = await saveAdminModules(draft)
      setSaved(res.value || draft)
      setDraft(res.value || draft)
      setMeta({ source: 'database', updatedAt: res.updatedAt, updatedBy: res.updatedBy || '' })
      showToast('Modules saved')
    } catch (err) {
      showToast(err.message || 'Save failed', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <PageShell>
      <PageHeader
        eyebrow="Configuration"
        title="Module Management"
        subtitle="Enable or disable product surfaces across the platform"
        icon={<NavGlyph name="compose" className="h-4 w-4" />}
      />
      <KpiRow className="design-kpi-row--5 mb-3 shrink-0">
        <KpiCard label="Modules" value={loading ? '…' : defs.length || Object.keys(draft).length} tone="accent" />
        <KpiCard label="Enabled" value={loading ? '…' : enabledCount} tone="soft" />
        <KpiCard label="Disabled" value={loading ? '…' : Math.max(0, (defs.length || 0) - enabledCount)} />
        <KpiCard label="Source" value={loading ? '…' : meta.source === 'database' ? 'Database' : 'Defaults'} />
        <KpiCard label="Updated" value={loading ? '…' : formatWhen(meta.updatedAt)} hint={meta.updatedBy || '-'} />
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
                ? 'Unsaved module changes'
                : meta.updatedAt
                  ? `Saved · ${formatWhen(meta.updatedAt)}`
                  : 'Using defaults until first save'
            }
          />
          <ContentCard>
            <SectionTitle title="Product modules" description="Toggles are stored as platform settings and audited" />
            {loading ? (
              <div className="mt-3 h-48 animate-pulse rounded-xl bg-[#eeead7]/60" aria-busy="true" />
            ) : (
              <ul className="mt-3 divide-y divide-[#757D6F]/15">
                {(defs.length
                  ? defs
                  : Object.keys(draft).map((id) => ({ id, label: id, description: '' }))
                ).map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#2D0000]">{m.label}</p>
                      {m.description ? <p className="text-xs text-[#3a2424]">{m.description}</p> : null}
                    </div>
                    <ToggleSwitch
                      id={`mod-${m.id}`}
                      checked={Boolean(draft[m.id])}
                      onChange={(on) => setDraft((d) => ({ ...d, [m.id]: on }))}
                      size="sm"
                    />
                  </li>
                ))}
              </ul>
            )}
          </ContentCard>
        </PageScroll>
      </PageBody>
    </PageShell>
  )
}

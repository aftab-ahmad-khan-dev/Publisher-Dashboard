import { useCallback, useEffect, useMemo, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import PageShell, { PageScroll, PageBody, KpiRow, KpiCard, ContentCard, SectionTitle, StatusPill } from '../../components/PageShell'
import AdminSaveBar from '../../components/admin/AdminSaveBar'
import { fetchAdminRoles, saveAdminRoles } from '../../lib/adminApi'
import { showToast } from '../../lib/toast'
import { NavGlyph } from '../../lib/navIcons'
import { FOCUS_RING, formatWhen } from '../../components/admin/adminUi'
import { adminRoleId, setAdminRole } from '../../lib/adminSession'

export default function AdminRolesPage() {
  const [roles, setRoles] = useState([])
  const [saved, setSaved] = useState([])
  const [perms, setPerms] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [meta, setMeta] = useState({ source: 'default', updatedAt: null })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetchAdminRoles()
      const list = res.value?.roles || []
      setRoles(list)
      setSaved(list)
      setPerms(res.permissionDefs || [])
      setSelectedId(list[0]?.id || '')
      setMeta({ source: res.source || 'default', updatedAt: res.updatedAt })
    } catch (err) {
      setError(err.message || 'Could not load roles')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const dirty = useMemo(() => JSON.stringify(roles) !== JSON.stringify(saved), [roles, saved])
  const selected = roles.find((r) => r.id === selectedId) || roles[0] || null
  const activeRoleId = adminRoleId()

  const useSelectedRole = () => {
    if (!selected) return
    if (!setAdminRole(selected.id, selected.label)) {
      showToast('Could not switch role', 'error')
      return
    }
    showToast(`Admin Panel now using ${selected.label}`)
    window.location.reload()
  }

  const togglePerm = (permId) => {
    if (!selected) return
    setRoles((list) =>
      list.map((r) => {
        if (r.id !== selected.id) return r
        if (r.permissions.includes('*')) return r
        const has = r.permissions.includes(permId)
        const permissions = has ? r.permissions.filter((p) => p !== permId) : [...r.permissions, permId]
        return { ...r, permissions }
      }),
    )
  }

  const onSave = async () => {
    setSaving(true)
    try {
      const res = await saveAdminRoles(roles)
      const next = res.value?.roles || roles
      setRoles(next)
      setSaved(next)
      setMeta({ source: 'database', updatedAt: res.updatedAt })
      showToast('Roles saved')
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
        title="Roles & Permissions"
        subtitle="Define what each admin role can do in the Admin Panel"
        icon={<NavGlyph name="users" className="h-4 w-4" />}
      />
      <KpiRow className="design-kpi-row--5 mb-3 shrink-0">
        <KpiCard label="Roles" value={loading ? '…' : roles.length} tone="accent" />
        <KpiCard label="Permissions" value={loading ? '…' : perms.length} />
        <KpiCard label="Source" value={loading ? '…' : meta.source === 'database' ? 'Database' : 'Defaults'} />
        <KpiCard label="Selected" value={selected?.label || '-'} tone="soft" />
        <KpiCard label="Updated" value={loading ? '…' : formatWhen(meta.updatedAt)} />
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
            onDiscard={() => setRoles(saved)}
            status={dirty ? 'Unsaved role changes' : 'Role matrix saved'}
          />
          {loading ? (
            <div className="h-56 animate-pulse rounded-xl bg-[#eeead7]/60" aria-busy="true" />
          ) : (
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)]">
              <ContentCard className="!p-0 overflow-hidden">
                <div className="border-b border-[#757D6F]/15 px-4 py-3">
                  <SectionTitle title="Roles" description="Select a role to edit permissions" />
                </div>
                <ul>
                  {roles.map((r) => {
                    const active = (selected?.id || '') === r.id
                    return (
                      <li key={r.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(r.id)}
                          className={`flex w-full items-start justify-between gap-2 border-b border-[#757D6F]/10 px-4 py-3 text-left ${
                            active ? 'bg-[#6d0808]/[0.07]' : 'hover:bg-[#eeead7]/35'
                          } ${FOCUS_RING}`}
                        >
                          <div>
                            <p className="text-sm font-bold text-[#2D0000]">{r.label}</p>
                            <p className="text-xs text-[#3a2424]">{r.description}</p>
                          </div>
                          <StatusPill tone={r.permissions.includes('*') ? 'accent' : 'muted'}>
                            {r.permissions.includes('*') ? 'Full' : `${r.permissions.length} perms`}
                          </StatusPill>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </ContentCard>

              <ContentCard>
                {selected ? (
                  <>
                    <SectionTitle
                      title={selected.label}
                      description={selected.description}
                      action={
                        <button
                          type="button"
                          onClick={useSelectedRole}
                          className={`btn-secondary px-3 py-1.5 text-[11px] ${FOCUS_RING}`}
                        >
                          {activeRoleId === selected.id ? 'Active session role' : 'Use this role'}
                        </button>
                      }
                    />
                    {activeRoleId === selected.id ? (
                      <p className="mt-2 text-[11px] font-semibold text-[#5a6b52]">
                        This role drives Admin Panel nav, CTAs, and write actions right now.
                      </p>
                    ) : null}
                    {selected.permissions.includes('*') ? (
                      <p className="mt-3 rounded-xl border border-[#6d0808]/20 bg-[#6d0808]/5 px-3 py-2 text-xs font-semibold text-[#6d0808]">
                        Super Admin has all permissions and cannot be narrowed here.
                      </p>
                    ) : (
                      <ul className="mt-3 space-y-2">
                        {perms
                          .filter((p) => p.id !== '*')
                          .map((p) => {
                            const on = selected.permissions.includes(p.id)
                            return (
                              <li
                                key={p.id}
                                className="flex items-center justify-between gap-3 rounded-xl border border-[#757D6F]/15 bg-white px-3 py-2"
                              >
                                <div>
                                  <p className="text-xs font-bold text-[#2D0000]">{p.label}</p>
                                  <p className="font-mono text-[10px] text-[#3a2424]">{p.id}</p>
                                </div>
                                <input
                                  type="checkbox"
                                  className="accent-[#6d0808]"
                                  checked={on}
                                  onChange={() => togglePerm(p.id)}
                                  aria-label={p.label}
                                />
                              </li>
                            )
                          })}
                      </ul>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-[#3a2424]">Select a role.</p>
                )}
              </ContentCard>
            </div>
          )}
        </PageScroll>
      </PageBody>
    </PageShell>
  )
}

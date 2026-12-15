import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { fetchAdminUsers } from '../../lib/backendApi'
import PageHeader from '../../components/PageHeader'
import PageShell, { PageScroll, PageBody, KpiRow, KpiCard } from '../../components/PageShell'
import UsersPanel from '../../components/admin/UsersPanel'
import { NavGlyph } from '../../lib/navIcons'

const LEGACY_TAB_ROUTES = {
  payments: '/admin/payments',
  banks: '/admin/bank-details',
  bank: '/admin/bank-details',
  subscriptions: '/admin/subscriptions',
  audit: '/admin/audit-log',
}

export default function AdminUsersListPage() {
  const [searchParams] = useSearchParams()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const legacyTab = String(searchParams.get('tab') || '').toLowerCase()
  const legacyTarget = LEGACY_TAB_ROUTES[legacyTab] || null

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const usersRes = await fetchAdminUsers()
      setUsers(usersRes.users || [])
    } catch (err) {
      setError(err.message || 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (legacyTarget) return
    load()
  }, [legacyTarget, load])

  if (legacyTarget) return <Navigate to={legacyTarget} replace />

  const activeCount = users.filter(
    (u) => u.hasApiConfig || u.subscription?.status === 'active',
  ).length
  const pendingCount = users.filter((u) => u.subscription?.status === 'pending').length
  const planCounts = useMemo(() => {
    const c = { starter: 0, growth: 0, pro: 0 }
    for (const u of users) {
      const id = u.subscription?.plan
      if (id && id in c && u.subscription?.status === 'active') c[id] += 1
    }
    return c
  }, [users])

  return (
    <PageShell>
      <PageHeader
        eyebrow="Operations"
        title="Users"
        subtitle="Manage user accounts, roles, plans, access and activity."
        icon={<NavGlyph name="users" className="h-4 w-4" />}
      />
      <KpiRow className="design-kpi-row--5 mb-3 shrink-0">
        <KpiCard label="Total users" value={loading ? '…' : users.length} tone="accent" />
        <KpiCard label="Active users" value={loading ? '…' : activeCount} tone="soft" />
        <KpiCard
          label="Pending users"
          value={loading ? '…' : pendingCount}
          hint={pendingCount ? 'Requires action' : 'Clear'}
        />
        <KpiCard label="Suspended" value={0} />
        <KpiCard
          label="Total plans"
          value={
            loading ? '…' : `S ${planCounts.starter} · G ${planCounts.growth} · P ${planCounts.pro}`
          }
          hint="Active starter / growth / pro"
        />
      </KpiRow>
      <PageBody className="flex min-h-0 flex-col">
        <PageScroll className="pb-6">
          {error ? (
            <div className="saas-content-card p-6 text-center text-[#6d0808]" role="alert">
              {error}
            </div>
          ) : loading ? (
            <div className="saas-content-card h-48 animate-pulse" aria-busy="true" />
          ) : (
            <UsersPanel users={users} onChanged={load} />
          )}
        </PageScroll>
      </PageBody>
    </PageShell>
  )
}

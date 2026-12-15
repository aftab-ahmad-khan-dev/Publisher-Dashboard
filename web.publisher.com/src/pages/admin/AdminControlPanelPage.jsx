import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  fetchAdminPayments,
  fetchAdminSignups,
  fetchAdminUsers,
} from '../../lib/backendApi'
import PageShell, { PageScroll, KpiRow, KpiCard } from '../../components/PageShell'
import ControlPanelActivity, { buildActivitySeries } from '../../components/admin/ControlPanelActivity'
import {
  ControlPanelQuickActions,
  ControlPanelModules,
  ControlPanelPlans,
  ControlPanelSystem,
  ControlPanelAuditTable,
} from '../../components/admin/ControlPanelWidgets'
const PLAN_AMOUNT = { starter: 19.99, growth: 39.99, pro: 49.99 }

function money(n) {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(n || 0)
  } catch {
    return `$${(Number(n) || 0).toFixed(2)}`
  }
}

function monthRevenue(payments) {
  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth()
  let total = 0
  for (const p of payments || []) {
    const st = String(p.status || '').toLowerCase()
    if (st !== 'approved' && st !== 'active' && st !== 'completed') continue
    const d = new Date(p.reviewedAt || p.createdAt || 0)
    if (d.getFullYear() !== y || d.getMonth() !== m) continue
    total += Number(p.amount || p.price || PLAN_AMOUNT[p.plan] || 0)
  }
  return total
}

function auditRows(payments) {
  return (payments || []).slice(0, 12).map((pay) => {
    const st = String(pay.status || '').toLowerCase()
    const tone = st === 'rejected' || st === 'failed' ? 'danger' : st === 'pending' ? 'warn' : 'success'
    const statusLabel =
      st === 'pending'
        ? 'Pending'
        : st === 'rejected'
          ? 'Rejected'
          : st === 'approved' || st === 'active'
            ? 'Success'
            : st || 'Logged'
    return {
      id: pay.id,
      createdAt: pay.reviewedAt || pay.createdAt,
      actor: pay.reviewedBy || pay.userEmail || '-',
      action: st === 'approved' || st === 'active' ? 'Activate Plan' : `Payment ${st || 'update'}`,
      detail: [pay.userEmail, pay.plan ? `Plan: ${pay.plan}` : null].filter(Boolean).join(' · ') || '-',
      tone,
      statusLabel,
    }
  })
}

/** Design admin-01 Control Panel overview. Title lives in AdminTopBar. */
export default function AdminControlPanelPage() {
  const [loading, setLoading] = useState(true)
  const [users, setUsers] = useState([])
  const [payments, setPayments] = useState([])
  const [signups, setSignups] = useState([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [u, p, s] = await Promise.all([
        fetchAdminUsers().catch(() => ({ users: [] })),
        fetchAdminPayments().catch(() => ({ payments: [] })),
        fetchAdminSignups().catch(() => ({ signups: [] })),
      ])
      setUsers(u.users || [])
      setPayments(p.payments || [])
      setSignups(s.signups || [])
    } catch (err) {
      setError(err.message || 'Failed to load control panel')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const pending = payments.filter((x) => x.status === 'pending').length
  const activeSubs = signups.filter((x) => x.status === 'active').length
  const revenue = useMemo(() => monthRevenue(payments), [payments])
  const series = useMemo(() => buildActivitySeries(users, signups), [users, signups])
  const audit = useMemo(() => auditRows(payments), [payments])

  return (
    <PageShell className="admin-control-panel">
      <KpiRow className="design-kpi-row--5 mb-3 shrink-0">
        <KpiCard label="Total users" value={loading ? '…' : users.length} tone="accent" trend={0} />
        <KpiCard label="Active subscriptions" value={loading ? '…' : activeSubs} trend={0} />
        <KpiCard label="Pending receipts" value={loading ? '…' : pending} hint="Needs review" />
        <KpiCard label="Revenue (this month)" value={loading ? '…' : money(revenue)} tone="soft" />
        <KpiCard label="System status" value="Operational" hint="Admin environment" />
      </KpiRow>

      <PageScroll className="space-y-4 pb-6">
        {error ? (
          <div className="saas-content-card p-4 text-sm text-[#6d0808]" role="alert">
            {error}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(17rem,0.85fr)]">
          <ControlPanelActivity series={series} />
          <ControlPanelQuickActions />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <ControlPanelModules />
          <ControlPanelPlans signups={signups} />
          <ControlPanelSystem />
        </div>

        <ControlPanelAuditTable rows={audit} />
      </PageScroll>
    </PageShell>
  )
}

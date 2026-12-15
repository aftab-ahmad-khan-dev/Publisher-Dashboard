import { useCallback, useEffect, useState } from 'react'
import { fetchAdminPayments, fetchAdminSignups, fetchAdminUsers } from '../../lib/backendApi'
import PageHeader from '../../components/PageHeader'
import PageShell, { PageScroll, PageBody, KpiRow, KpiCard } from '../../components/PageShell'
import PaymentsPanel from '../../components/admin/PaymentsPanel'
import { NavGlyph } from '../../lib/navIcons'

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState([])
  const [signups, setSignups] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [paymentsRes, signupsRes] = await Promise.all([
        fetchAdminPayments(),
        fetchAdminSignups(),
        fetchAdminUsers().catch(() => ({ users: [] })),
      ])
      setPayments(paymentsRes.payments || [])
      setSignups(signupsRes.signups || [])
    } catch (err) {
      setError(err.message || 'Failed to load payments')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const pendingPayments = payments.filter((p) => p.status === 'pending').length
  const approved = payments.filter((p) => p.status === 'approved' || p.status === 'active').length
  const rejected = payments.filter((p) => p.status === 'rejected').length
  const activeSubs = signups.filter((s) => s.status === 'active').length

  return (
    <PageShell>
      <PageHeader
        eyebrow="Operations"
        title="Payments & Receipts"
        subtitle="Review user receipts, verify payments and activate plans"
        icon={<NavGlyph name="billing" className="h-4 w-4" />}
      />
      <KpiRow className="design-kpi-row--5 mb-3 shrink-0">
        <KpiCard label="Total receipts" value={loading ? '…' : payments.length} tone="accent" />
        <KpiCard label="Approved" value={loading ? '…' : approved} tone="soft" />
        <KpiCard
          label="Pending review"
          value={loading ? '…' : pendingPayments}
          hint={pendingPayments ? 'Requires action' : 'Clear'}
        />
        <KpiCard label="Rejected" value={loading ? '…' : rejected} />
        <KpiCard label="Activated plans" value={loading ? '…' : activeSubs} tone="soft" />
      </KpiRow>
      <PageBody className="flex min-h-0 flex-col">
        <PageScroll className="pb-6">
          {error ? (
            <div className="saas-content-card border border-rose-500/20 bg-rose-500/5 p-6 text-center" role="alert">
              <p className="font-medium text-[#6d0808]">{error}</p>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="saas-content-card h-48 animate-pulse" />
              ))}
            </div>
          ) : (
            <PaymentsPanel payments={payments} onChanged={load} />
          )}
        </PageScroll>
      </PageBody>
    </PageShell>
  )
}

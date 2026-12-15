import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchAdminSignups } from '../../lib/backendApi'
import PageHeader from '../../components/PageHeader'
import PageShell, { PageScroll, PageBody, KpiRow, KpiCard } from '../../components/PageShell'
import SubscriptionsPanel, { subscriptionKpis } from '../../components/admin/SubscriptionsPanel'
import { NavGlyph } from '../../lib/navIcons'

export default function AdminSubscriptionsPage() {
  const [signups, setSignups] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const signupsRes = await fetchAdminSignups()
      setSignups(signupsRes.signups || [])
    } catch (err) {
      setError(err.message || 'Failed to load subscriptions')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const kpis = useMemo(() => subscriptionKpis(signups), [signups])

  return (
    <PageShell>
      <PageHeader
        eyebrow="Operations"
        title="Subscriptions"
        subtitle="Manage user plans, activations, renewals and subscription lifecycle."
        icon={<NavGlyph name="billing" className="h-4 w-4" />}
      />
      <KpiRow className="design-kpi-row--5 mb-3 shrink-0">
        <KpiCard label="Total subscriptions" value={loading ? '…' : kpis.total} tone="accent" />
        <KpiCard label="Active" value={loading ? '…' : kpis.active} tone="soft" />
        <KpiCard
          label="Expiring soon"
          value={loading ? '…' : kpis.expiring}
          hint={kpis.expiring ? 'Within 7 days' : 'Clear'}
        />
        <KpiCard label="Expired" value={loading ? '…' : kpis.expired} />
        <KpiCard label="Cancelled" value={loading ? '…' : kpis.cancelled} />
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
            <SubscriptionsPanel signups={signups} onChanged={load} />
          )}
        </PageScroll>
      </PageBody>
    </PageShell>
  )
}

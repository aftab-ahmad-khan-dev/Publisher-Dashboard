import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../../components/PageHeader'
import PageShell, { PageScroll, PageBody, KpiRow, KpiCard, ContentCard, SectionTitle, StatusPill } from '../../components/PageShell'
import { fetchAdminPlansConfig } from '../../lib/adminApi'
import { fetchAdminSignups } from '../../lib/backendApi'
import { PLAN_META } from '../../lib/plans'
import { NavGlyph } from '../../lib/navIcons'
import { FOCUS_RING } from '../../components/admin/adminUi'

function money(n) {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(n || 0)
  } catch {
    return `$${(Number(n) || 0).toFixed(2)}`
  }
}

export default function AdminPlansPage() {
  const [serverPlans, setServerPlans] = useState([])
  const [signups, setSignups] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [plansRes, signupsRes] = await Promise.all([
        fetchAdminPlansConfig(),
        fetchAdminSignups().catch(() => ({ signups: [] })),
      ])
      setServerPlans(plansRes.plans || [])
      setNote(plansRes.note || '')
      setSignups(signupsRes.signups || [])
    } catch (err) {
      setError(err.message || 'Could not load plans')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const counts = useMemo(() => {
    const c = { starter: 0, growth: 0, pro: 0 }
    for (const s of signups) {
      if (s.status !== 'active') continue
      const id = String(s.plan || '').toLowerCase()
      if (id in c) c[id] += 1
    }
    return c
  }, [signups])

  const activeTotal = counts.starter + counts.growth + counts.pro

  return (
    <PageShell>
      <PageHeader
        eyebrow="Configuration"
        title="Plans & Pricing"
        subtitle="Catalog of bank-transfer plans, features, and active subscriber mix"
        icon={<NavGlyph name="billing" className="h-4 w-4" />}
        action={
          <Link to="/admin/subscriptions" className={`btn-secondary px-3 py-1.5 text-xs ${FOCUS_RING}`}>
            Open subscriptions
          </Link>
        }
      />
      <KpiRow className="design-kpi-row--5 mb-3 shrink-0">
        <KpiCard label="Plans" value={3} tone="accent" />
        <KpiCard label="Active subs" value={loading ? '…' : activeTotal} tone="soft" />
        <KpiCard label="Starter" value={loading ? '…' : counts.starter} />
        <KpiCard label="Growth" value={loading ? '…' : counts.growth} />
        <KpiCard label="Pro" value={loading ? '…' : counts.pro} />
      </KpiRow>
      <PageBody className="flex min-h-0 flex-col">
        <PageScroll className="space-y-3 pb-6">
          {error ? (
            <div className="saas-content-card p-4 text-sm text-[#6d0808]" role="alert">
              {error}
            </div>
          ) : null}
          {note ? (
            <p className="rounded-xl border border-[#757D6F]/20 bg-white px-3 py-2 text-xs font-semibold text-[#3a2424]">
              {note}
            </p>
          ) : null}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            {['starter', 'growth', 'pro'].map((id) => {
              const meta = PLAN_META[id]
              const server = serverPlans.find((p) => p.id === id)
              const price = server?.price ?? meta.price
              const credits = server?.aiCredits
              return (
                <ContentCard key={id}>
                  <div className="flex items-start justify-between gap-2">
                    <SectionTitle title={meta.name} description={meta.blurb} />
                    <StatusPill tone="success">Active</StatusPill>
                  </div>
                  <p className="mt-3 text-3xl font-extrabold text-[#2D0000]">
                    {money(price)}
                    <span className="text-sm font-medium text-[#3a2424]">/mo</span>
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#3a2424]">
                    {counts[id]} active user{counts[id] === 1 ? '' : 's'}
                    {credits != null ? ` · ${credits.toLocaleString()} AI credits/mo` : ''}
                  </p>
                  <ul className="mt-4 space-y-1.5">
                    {(meta.features || []).map((f) => (
                      <li key={f} className="flex gap-2 text-xs font-semibold text-[#2D0000]">
                        <span className="text-[#5a6b52]" aria-hidden>
                          ✓
                        </span>
                        {f}
                      </li>
                    ))}
                  </ul>
                </ContentCard>
              )
            })}
          </div>
        </PageScroll>
      </PageBody>
    </PageShell>
  )
}

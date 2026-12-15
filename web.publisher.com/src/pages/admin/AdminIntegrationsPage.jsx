import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../../components/PageHeader'
import PageShell, { PageScroll, PageBody, KpiRow, KpiCard, ContentCard, SectionTitle, StatusPill } from '../../components/PageShell'
import { fetchAdminIntegrations } from '../../lib/adminApi'
import { NavGlyph } from '../../lib/navIcons'
import { FOCUS_RING } from '../../components/admin/adminUi'

export default function AdminIntegrationsPage() {
  const [rows, setRows] = useState([])
  const [summary, setSummary] = useState({ total: 0, configured: 0, missing: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetchAdminIntegrations()
      setRows(res.integrations || [])
      setSummary(res.summary || { total: 0, configured: 0, missing: 0 })
    } catch (err) {
      setError(err.message || 'Could not load integrations')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <PageShell>
      <PageHeader
        eyebrow="Configuration"
        title="Integrations"
        subtitle="Provider readiness from environment config (secrets are never shown)"
        icon={<NavGlyph name="connect" className="h-4 w-4" />}
        action={
          <Link to="/admin/bank-details" className={`btn-secondary px-3 py-1.5 text-xs ${FOCUS_RING}`}>
            Bank details
          </Link>
        }
      />
      <KpiRow className="design-kpi-row--5 mb-3 shrink-0">
        <KpiCard label="Providers" value={loading ? '…' : summary.total} tone="accent" />
        <KpiCard label="Configured" value={loading ? '…' : summary.configured} tone="soft" />
        <KpiCard label="Missing" value={loading ? '…' : summary.missing} hint={summary.missing ? 'Check env' : 'Clear'} />
        <KpiCard label="Auth" value={rows.find((r) => r.id === 'clerk')?.configured ? 'Clerk' : 'Dev headers'} />
        <KpiCard label="Database" value={rows.find((r) => r.id === 'mongo')?.configured ? 'Ready' : 'Check env'} />
      </KpiRow>
      <PageBody className="flex min-h-0 flex-col">
        <PageScroll className="space-y-3 pb-6">
          {error ? (
            <div className="saas-content-card p-4 text-sm text-[#6d0808]" role="alert">
              {error}
            </div>
          ) : null}
          <ContentCard>
            <SectionTitle
              title="Platform connectors"
              description="Boolean readiness only - set keys in api.publisher.com/.env"
            />
            {loading ? (
              <div className="mt-3 h-40 animate-pulse rounded-xl bg-[#eeead7]/60" aria-busy="true" />
            ) : (
              <ul className="mt-3 divide-y divide-[#757D6F]/15">
                {rows.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-sm font-bold text-[#2D0000]">{r.label}</p>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#3a2424]">{r.id}</p>
                    </div>
                    <StatusPill tone={r.configured ? 'success' : 'warn'}>
                      {r.configured ? 'Configured' : 'Not set'}
                    </StatusPill>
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

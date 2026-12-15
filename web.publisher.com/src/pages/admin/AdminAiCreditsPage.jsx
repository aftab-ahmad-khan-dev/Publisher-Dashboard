import { useCallback, useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import PageShell, { PageScroll, PageBody, KpiRow, KpiCard, ContentCard, SectionTitle, StatusPill } from '../../components/PageShell'
import { fetchAdminAiCredits } from '../../lib/adminApi'
import { NavGlyph } from '../../lib/navIcons'
import { formatWhen } from '../../components/admin/adminUi'

const COST_LABELS = {
  postPack: 'Post pack',
  image: 'Image',
  templateVideo: 'Template video',
  aiVideo: 'AI video',
  trendScan: 'Trend scan',
}

export default function AdminAiCreditsPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await fetchAdminAiCredits())
    } catch (err) {
      setError(err.message || 'Could not load AI credits')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const summary = data?.summary || {}
  const accounts = data?.accounts || []
  const allowances = data?.allowances || {}
  const costs = data?.costs || {}
  const packs = data?.topupPacks || []

  return (
    <PageShell>
      <PageHeader
        eyebrow="Configuration"
        title="AI & Credits"
        subtitle="Allowances, action costs, top-up packs, and workspace credit accounts"
        icon={<NavGlyph name="aiStudio" className="h-4 w-4" />}
        action={
          <button type="button" className="btn-secondary px-3 py-1.5 text-xs" onClick={load} disabled={loading}>
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        }
      />
      <KpiRow className="design-kpi-row--5 mb-3 shrink-0">
        <KpiCard label="Credit accounts" value={loading ? '…' : summary.workspaces ?? 0} tone="accent" />
        <KpiCard label="Low balance" value={loading ? '…' : summary.lowBalance ?? 0} hint="Needs attention" />
        <KpiCard label="Credits used" value={loading ? '…' : (summary.totalUsed ?? 0).toLocaleString()} tone="soft" />
        <KpiCard label="Starter allowance" value={allowances.starter ?? '-'} />
        <KpiCard label="Pro allowance" value={allowances.pro ?? '-'} />
      </KpiRow>
      <PageBody className="flex min-h-0 flex-col">
        <PageScroll className="space-y-3 pb-6">
          {error ? (
            <div className="saas-content-card p-4 text-sm text-[#6d0808]" role="alert">
              {error}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <ContentCard>
              <SectionTitle title="Monthly allowances" description="By plan (server config)" />
              <ul className="mt-3 space-y-2">
                {['starter', 'growth', 'pro'].map((id) => (
                  <li
                    key={id}
                    className="flex items-center justify-between rounded-xl border border-[#757D6F]/15 bg-white px-3 py-2 text-xs"
                  >
                    <span className="font-bold capitalize text-[#2D0000]">{id}</span>
                    <span className="tabular-nums font-semibold text-[#3a2424]">
                      {(allowances[id] ?? 0).toLocaleString()} credits
                    </span>
                  </li>
                ))}
              </ul>
            </ContentCard>

            <ContentCard>
              <SectionTitle title="Action costs" description="Credits charged per AI action" />
              <ul className="mt-3 space-y-2">
                {Object.entries(costs).map(([k, v]) => (
                  <li
                    key={k}
                    className="flex items-center justify-between rounded-xl border border-[#757D6F]/15 bg-white px-3 py-2 text-xs"
                  >
                    <span className="font-bold text-[#2D0000]">{COST_LABELS[k] || k}</span>
                    <span className="tabular-nums font-semibold text-[#3a2424]">{v}</span>
                  </li>
                ))}
              </ul>
            </ContentCard>

            <ContentCard>
              <SectionTitle title="Top-up packs" description="Shown on Usage for workspaces" />
              <ul className="mt-3 space-y-2">
                {packs.map((p) => (
                  <li
                    key={`${p.credits}-${p.price}`}
                    className="flex items-center justify-between rounded-xl border border-[#757D6F]/15 bg-white px-3 py-2 text-xs"
                  >
                    <span className="font-bold text-[#2D0000]">{p.credits.toLocaleString()} credits</span>
                    <StatusPill tone="accent">${p.price}</StatusPill>
                  </li>
                ))}
                {!packs.length && !loading ? (
                  <li className="text-xs text-[#3a2424]">No packs configured.</li>
                ) : null}
              </ul>
            </ContentCard>
          </div>

          <ContentCard className="overflow-hidden !p-0">
            <div className="border-b border-[#757D6F]/15 px-4 py-3">
              <SectionTitle title="Workspace accounts" description="Recent credit balances" />
            </div>
            {loading ? (
              <div className="h-40 animate-pulse bg-[#eeead7]/40" aria-busy="true" />
            ) : !accounts.length ? (
              <p className="p-6 text-sm text-[#3a2424]">No credit accounts yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[40rem] text-left text-xs">
                  <thead className="bg-[#eeead7]/40 text-[10px] uppercase tracking-wide text-[#3a2424]">
                    <tr>
                      <th className="px-3 py-2.5 font-bold">Workspace</th>
                      <th className="px-3 py-2.5 font-bold">Plan</th>
                      <th className="px-3 py-2.5 font-bold">Allowance</th>
                      <th className="px-3 py-2.5 font-bold">Used</th>
                      <th className="px-3 py-2.5 font-bold">Balance</th>
                      <th className="px-3 py-2.5 font-bold">Period end</th>
                    </tr>
                  </thead>
                  <tbody>
                    {accounts.map((a) => (
                      <tr key={a.workspaceId} className="border-t border-[#757D6F]/10">
                        <td className="max-w-[12rem] truncate px-3 py-2.5 font-mono text-[11px] text-[#2D0000]">
                          {a.workspaceId}
                        </td>
                        <td className="px-3 py-2.5 font-semibold capitalize text-[#2D0000]">{a.plan || '-'}</td>
                        <td className="px-3 py-2.5 tabular-nums text-[#3a2424]">{a.monthlyAllowance}</td>
                        <td className="px-3 py-2.5 tabular-nums text-[#3a2424]">{a.used}</td>
                        <td className="px-3 py-2.5 tabular-nums font-bold text-[#2D0000]">{a.balance}</td>
                        <td className="px-3 py-2.5 text-[#3a2424]">{formatWhen(a.periodEnd)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </ContentCard>
        </PageScroll>
      </PageBody>
    </PageShell>
  )
}

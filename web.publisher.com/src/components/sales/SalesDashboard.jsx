import { useEffect, useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import KpiCard from '../design/KpiCard'
import { PIPELINE_STAGES, STAGE_LABELS, formatMoney } from '../../lib/salesConstants'
import { upsertSalesActivity } from '../../lib/backendApi'

const TIP = {
  background: '#ffffff',
  border: '1px solid rgba(45, 0, 0, 0.12)',
  borderRadius: 8,
  color: '#2D0000',
  fontSize: 12,
}

const FUNNEL_FILLS = ['#2D0000', '#4a0606', '#6d0808', '#8a3030', '#a86a64', '#c4a6a2', '#d9cfc0']

function localKey(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

function shortDate(iso) {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function relTime(iso) {
  if (!iso) return ''
  const diff = Date.now() - new Date(iso).getTime()
  if (!Number.isFinite(diff)) return ''
  const min = Math.round(diff / 60000)
  if (min < 1) return 'Just now'
  if (min < 60) return `${min}m ago`
  const hr = Math.round(min / 60)
  if (hr < 24) return `${hr}h ago`
  const day = Math.round(hr / 24)
  if (day < 14) return `${day}d ago`
  return shortDate(iso)
}

function pctChange(current, previous) {
  if (!previous) return current ? 100 : 0
  return Math.round(((current - previous) / previous) * 1000) / 10
}

function leadInFilters(lead, filters) {
  if (filters.setter && lead.setterName !== filters.setter) return false
  if (filters.closer && lead.closerName !== filters.closer) return false
  if (filters.source) {
    const src = String(lead.source || '').toLowerCase()
    if (!src.includes(String(filters.source).toLowerCase())) return false
  }
  const raw = lead.createdAt || lead.dateCreated
  if (filters.from && raw) {
    if (new Date(raw).getTime() < new Date(filters.from).getTime()) return false
  }
  if (filters.to && raw) {
    const end = new Date(filters.to)
    end.setHours(23, 59, 59, 999)
    if (new Date(raw).getTime() > end.getTime()) return false
  }
  return true
}

function fieldClass() {
  return 'mt-1 block w-full rounded-lg border border-[#2D0000]/10 bg-white px-2 py-1.5 text-sm text-[#2D0000]'
}

export default function SalesDashboard({
  metrics,
  filters = {},
  onFiltersChange,
  teamMembers = [],
  onRefresh,
  leads = [],
  importableCount = 0,
  onOpenLead,
}) {
  const [activity, setActivity] = useState({
    date: new Date().toISOString().slice(0, 10),
    setterName: '',
    dials: 0,
    dmsSent: 0,
    conversations: 0,
  })
  const [savingActivity, setSavingActivity] = useState(false)

  const setters = useMemo(
    () => teamMembers.filter((m) => m.role === 'setter' || m.role === 'both'),
    [teamMembers],
  )
  const closers = useMemo(
    () => teamMembers.filter((m) => m.role === 'closer' || m.role === 'both'),
    [teamMembers],
  )

  useEffect(() => {
    if (!activity.setterName && setters[0]?.name) {
      setActivity((a) => ({ ...a, setterName: setters[0].name }))
    }
  }, [setters, activity.setterName])

  const filtered = useMemo(
    () => leads.filter((lead) => leadInFilters(lead, filters || {})),
    [leads, filters],
  )

  const stageCounts = useMemo(() => {
    const counts = Object.fromEntries(PIPELINE_STAGES.map((s) => [s.id, 0]))
    for (const lead of filtered) {
      const stage = lead.pipelineStage || 'new'
      if (counts[stage] != null) counts[stage] += 1
      else counts.new += 1
    }
    return counts
  }, [filtered])

  const won = stageCounts.won || 0
  const inPipeline = Math.max(0, filtered.length - won - (stageCounts.lost || 0))

  const aov = useMemo(() => {
    const values = filtered
      .filter((lead) => lead.pipelineStage === 'won')
      .map((lead) => Number(lead.totalDealValue) || 0)
      .filter((n) => n > 0)
    if (values.length) return values.reduce((sum, n) => sum + n, 0) / values.length
    return Number(metrics?.closer?.averageDealSize) || 0
  }, [filtered, metrics])

  const leadTrend = useMemo(() => {
    if (filters?.from || filters?.to) return null
    const now = Date.now()
    const day = 86400000
    let current = 0
    let previous = 0
    for (const lead of leads) {
      const raw = lead.createdAt || lead.dateCreated
      if (!raw) continue
      const t = new Date(raw).getTime()
      if (t >= now - 14 * day) current += 1
      else if (t >= now - 28 * day) previous += 1
    }
    if (!current && !previous) return null
    return pctChange(current, previous)
  }, [leads, filters])

  const overview = useMemo(() => {
    const days = 14
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const rows = []
    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date(today)
      d.setDate(d.getDate() - i)
      rows.push({
        key: localKey(d),
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        leads: 0,
        won: 0,
      })
    }
    const index = Object.fromEntries(rows.map((row, i) => [row.key, i]))
    for (const lead of filtered) {
      const key = localKey(lead.createdAt || lead.dateCreated)
      const at = index[key]
      if (at == null) continue
      rows[at].leads += 1
      if (lead.pipelineStage === 'won') rows[at].won += 1
    }
    return rows
  }, [filtered])

  const sourceRows = useMemo(() => {
    const map = new Map()
    for (const lead of filtered) {
      const name = String(lead.source || '').trim() || 'Unknown'
      map.set(name, (map.get(name) || 0) + 1)
    }
    return [...map.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
  }, [filtered])

  const sourceMax = sourceRows[0]?.value || 1
  const recentLeads = useMemo(() => {
    return [...filtered]
      .sort(
        (a, b) =>
          new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0),
      )
      .slice(0, 6)
  }, [filtered])

  const goalPct = Math.max(0, Math.min(100, Number(metrics?.money?.goalCompletionPct) || 0))
  const goal = Number(metrics?.money?.revenueGoal) || 0
  const net = Number(metrics?.money?.netRevenue) || 0
  const ring = 2 * Math.PI * 32
  const dash = (goalPct / 100) * ring
  const overviewEmpty = overview.every((row) => !row.leads && !row.won)

  const saveActivity = async () => {
    if (!activity.setterName) return
    setSavingActivity(true)
    try {
      await upsertSalesActivity(activity)
      onRefresh?.()
    } finally {
      setSavingActivity(false)
    }
  }

  return (
    <div className="sales-v2">
      <div className="sales-v2-filters">
        <label className="text-xs text-[#4a3530]">
          From
          <input
            type="date"
            value={filters.from || ''}
            onChange={(e) => onFiltersChange({ ...filters, from: e.target.value })}
            className={fieldClass()}
          />
        </label>
        <label className="text-xs text-[#4a3530]">
          To
          <input
            type="date"
            value={filters.to || ''}
            onChange={(e) => onFiltersChange({ ...filters, to: e.target.value })}
            className={fieldClass()}
          />
        </label>
        <label className="text-xs text-[#4a3530]">
          Setter
          <select
            value={filters.setter || ''}
            onChange={(e) => onFiltersChange({ ...filters, setter: e.target.value })}
            className={fieldClass()}
          >
            <option value="">All</option>
            {setters.map((m) => (
              <option key={m.name} value={m.name}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-[#4a3530]">
          Closer
          <select
            value={filters.closer || ''}
            onChange={(e) => onFiltersChange({ ...filters, closer: e.target.value })}
            className={fieldClass()}
          >
            <option value="">All</option>
            {closers.map((m) => (
              <option key={m.name} value={m.name}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-[140px] flex-1 text-xs text-[#4a3530]">
          Source
          <input
            value={filters.source || ''}
            onChange={(e) => onFiltersChange({ ...filters, source: e.target.value })}
            placeholder="Any source"
            className={fieldClass()}
          />
        </label>
      </div>

      <div className="design-kpi-row">
        <KpiCard
          label="Total Leads"
          value={filtered.length.toLocaleString()}
          trend={leadTrend}
          hint="vs previous 14 days"
          tone="accent"
        />
        <KpiCard label="Won" value={won.toLocaleString()} hint="Closed deals" tone="soft" />
        <KpiCard label="In pipeline" value={inPipeline.toLocaleString()} hint="Active stages" />
        <KpiCard
          label="Importable / AOV"
          value={aov > 0 ? formatMoney(aov) : importableCount.toLocaleString()}
          hint={aov > 0 ? `${importableCount.toLocaleString()} importable meetings` : 'Avg deal not recorded'}
        />
      </div>

      <div className="sales-v2-main">
        <section className="sales-v2-card sales-v2-overview">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3>Leads overview</h3>
            <div className="flex items-center gap-3 text-[10px] font-semibold text-[#4a3530]">
              <span className="inline-flex items-center gap-1">
                <i className="mail-legend mail-legend--sent" /> Leads
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="mail-legend mail-legend--opened" /> Won
              </span>
            </div>
          </div>
          <div className="h-[220px]">
            {overviewEmpty ? (
              <p className="flex h-full items-center justify-center text-sm text-[#4a3530]">
                Leads show here as they are created.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={overview}>
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#4a3530', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    allowDecimals={false}
                    width={28}
                    tick={{ fill: '#4a3530', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={TIP} />
                  <Area type="monotone" dataKey="leads" stroke="#6d0808" fill="#6d0808" fillOpacity={0.16} strokeWidth={2} />
                  <Area type="monotone" dataKey="won" stroke="#a86a64" fill="#a86a64" fillOpacity={0.12} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="sales-v2-card sales-v2-funnel">
          <h3 className="mb-3">Pipeline funnel</h3>
          <ol className="sales-vfunnel">
            {PIPELINE_STAGES.map((stage, index) => {
              const count = stageCounts[stage.id] || 0
              const pct = filtered.length ? Math.round((count / filtered.length) * 100) : 0
              const dark = index < 4
              return (
                <li key={stage.id} className="sales-vfunnel__row">
                  <span
                    className="sales-vfunnel__bar"
                    style={{
                      width: `${100 - index * 8}%`,
                      background: FUNNEL_FILLS[index] || '#eeead7',
                      color: dark ? '#eeead7' : '#2D0000',
                    }}
                  >
                    {stage.label}
                  </span>
                  <span className="sales-vfunnel__meta">
                    {count.toLocaleString()}
                    <small>{pct}%</small>
                  </span>
                </li>
              )
            })}
          </ol>
        </section>

        <aside className="sales-v2-side">
          <section className="sales-v2-card">
            <h3 className="mb-3">Top sources</h3>
            {sourceRows.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#4a3530]">No sources yet.</p>
            ) : (
              <ul className="space-y-3">
                {sourceRows.slice(0, 5).map((row) => (
                  <li key={row.name}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-semibold text-[#2D0000]">{row.name}</span>
                      <span className="tabular-nums text-[#4a3530]">
                        {row.value} · {Math.round((row.value / Math.max(filtered.length, 1)) * 100)}%
                      </span>
                    </div>
                    <div className="sales-v2-track">
                      <span style={{ width: `${Math.max(8, (row.value / sourceMax) * 100)}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="sales-v2-card">
            <h3 className="mb-3">Sales goal</h3>
            <div className="flex items-center gap-3">
              <div className="relative h-20 w-20 shrink-0">
                <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80" aria-hidden>
                  <circle cx="40" cy="40" r="32" stroke="#eeead7" strokeWidth="8" fill="none" />
                  <circle
                    cx="40"
                    cy="40"
                    r="32"
                    stroke="#6d0808"
                    strokeWidth="8"
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray={`${dash} ${ring - dash}`}
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-[#2D0000]">
                  {Math.round(goalPct)}%
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#2D0000]">
                  {formatMoney(net)} / {goal ? formatMoney(goal) : 'No goal'}
                </p>
                <p className="mt-1 text-[11px] text-[#4a3530]">
                  {goal ? 'Net revenue against the team goal' : 'Set a revenue goal in Team'}
                </p>
              </div>
            </div>
          </section>

          <section className="sales-v2-card">
            <h3 className="mb-3">Recent activity</h3>
            {recentLeads.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#4a3530]">No lead activity yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {recentLeads.map((lead) => (
                  <li key={lead.id} className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#2D0000]">
                        {lead.name || lead.email || 'Lead'}
                      </p>
                      <p className="truncate text-[11px] text-[#4a3530]">
                        {STAGE_LABELS[lead.pipelineStage] || 'New'}
                        {lead.source ? ` · ${lead.source}` : ''}
                      </p>
                    </div>
                    <time className="shrink-0 text-[10px] text-[#4a3530]">
                      {relTime(lead.updatedAt || lead.createdAt)}
                    </time>
                  </li>
                ))}
              </ul>
            )}
            {metrics?.agingLeads?.length ? (
              <p className="mt-3 text-[11px] font-semibold text-[#6d0808]">
                {metrics.agingLeads.length} follow-up aging
              </p>
            ) : null}

            <details className="mt-3 border-t border-[#2D0000]/10 pt-3">
              <summary className="cursor-pointer text-xs font-semibold text-[#6d0808]">
                Log setter activity
              </summary>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="text-[11px] text-[#4a3530]">
                  Date
                  <input
                    type="date"
                    value={activity.date}
                    onChange={(e) => setActivity((a) => ({ ...a, date: e.target.value }))}
                    className={fieldClass()}
                  />
                </label>
                <label className="text-[11px] text-[#4a3530]">
                  Setter
                  <input
                    list="dash-setters"
                    value={activity.setterName}
                    onChange={(e) => setActivity((a) => ({ ...a, setterName: e.target.value }))}
                    className={fieldClass()}
                  />
                  <datalist id="dash-setters">
                    {setters.map((m) => (
                      <option key={m.name} value={m.name} />
                    ))}
                  </datalist>
                </label>
                {['dials', 'dmsSent', 'conversations'].map((key) => (
                  <label key={key} className="text-[11px] text-[#4a3530]">
                    {key === 'dmsSent' ? 'DMs sent' : key.charAt(0).toUpperCase() + key.slice(1)}
                    <input
                      type="number"
                      min={0}
                      value={activity[key]}
                      onChange={(e) =>
                        setActivity((a) => ({ ...a, [key]: Number(e.target.value) || 0 }))
                      }
                      className={fieldClass()}
                    />
                  </label>
                ))}
              </div>
              <button
                type="button"
                disabled={savingActivity || !activity.setterName}
                onClick={saveActivity}
                className="btn-primary mt-2 px-3 py-1.5 text-xs disabled:opacity-50"
              >
                {savingActivity ? 'Saving...' : 'Save activity'}
              </button>
            </details>
          </section>
        </aside>

        <section className="sales-v2-card sales-v2-sources">
          <h3 className="mb-3">Leads by source</h3>
          <div className="h-[220px]">
            {sourceRows.length === 0 ? (
              <p className="flex h-full items-center justify-center text-sm text-[#4a3530]">
                Source bars appear when leads have a source.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sourceRows.slice(0, 8)} layout="vertical" margin={{ left: 8, right: 12 }}>
                  <XAxis type="number" hide allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={96}
                    tick={{ fill: '#4a3530', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={TIP} />
                  <Bar dataKey="value" fill="#6d0808" radius={[0, 4, 4, 0]} barSize={14} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="sales-v2-card sales-v2-table">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3>Recent leads</h3>
            <span className="text-[11px] text-[#4a3530]">{filtered.length.toLocaleString()} in view</span>
          </div>
          <div className="overflow-x-auto">
            <table className="sales-v2-leads">
              <thead>
                <tr>
                  <th>Lead</th>
                  <th>Source</th>
                  <th>Stage</th>
                  <th>Value</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {recentLeads.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-sm text-[#4a3530]">
                      No leads match these filters.
                    </td>
                  </tr>
                ) : (
                  recentLeads.map((lead) => (
                    <tr key={lead.id}>
                      <td>
                        <button
                          type="button"
                          className="text-left"
                          onClick={() => onOpenLead?.(lead)}
                        >
                          <span className="block font-semibold text-[#2D0000]">
                            {lead.name || 'Unnamed lead'}
                          </span>
                          <span className="block text-[11px] text-[#4a3530]">
                            {lead.email || lead.company || '-'}
                          </span>
                        </button>
                      </td>
                      <td>{lead.source || '-'}</td>
                      <td>
                        <span className={`sales-v2-stage sales-v2-stage--${lead.pipelineStage || 'new'}`}>
                          {STAGE_LABELS[lead.pipelineStage] || 'New'}
                        </span>
                      </td>
                      <td className="tabular-nums">{formatMoney(lead.totalDealValue || 0)}</td>
                      <td>{shortDate(lead.updatedAt || lead.createdAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  )
}

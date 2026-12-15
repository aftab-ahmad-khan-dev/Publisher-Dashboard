import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchAuditLog } from '../../lib/adminApi'
import { EmptyState, StatusPill, ContentCard } from '../PageShell'
import { FOCUS_RING, formatWhen } from './adminUi'
import {
  CATEGORY_TABS,
  actionLabel,
  targetLabel,
  describeMeta,
  classify,
  initials,
  displayName,
  refId,
  exportCsv,
} from './auditLogUi'

/** Design admin-02 audit trail: filters, table, detail panel (maroon). */
export default function AuditLogPanel({ refreshKey = 0, onStats }) {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [actionFilter, setActionFilter] = useState('all')
  const [selectedId, setSelectedId] = useState('')
  const [checked, setChecked] = useState(() => new Set())

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetchAuditLog()
      const list = res.entries || []
      setEntries(list)
      setSelectedId((prev) => (list.some((e) => e.id === prev) ? prev : list[0]?.id || ''))
    } catch (err) {
      setError(err.message || 'Could not load audit log')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  const counts = useMemo(() => {
    const c = { all: entries.length, user: 0, admin: 0, system: 0, security: 0 }
    for (const e of entries) c[classify(e)] += 1
    return c
  }, [entries])

  useEffect(() => {
    onStats?.(counts)
  }, [counts, onStats])

  const actionOptions = useMemo(() => {
    const set = new Set(entries.map((e) => e.action).filter(Boolean))
    return Array.from(set).sort()
  }, [entries])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return entries.filter((e) => {
      if (filter !== 'all' && classify(e) !== filter) return false
      if (actionFilter !== 'all' && e.action !== actionFilter) return false
      if (!q) return true
      const hay = [e.actor, e.action, e.target, describeMeta(e.meta), e.id]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
  }, [entries, filter, query, actionFilter])

  const selected = filtered.find((e) => e.id === selectedId) || filtered[0] || null

  const toggleCheck = (id) => {
    setChecked((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAll = () => {
    if (checked.size === filtered.length) setChecked(new Set())
    else setChecked(new Set(filtered.map((e) => e.id)))
  }

  const exportRows = () => {
    const ids = checked.size ? checked : null
    const rows = ids ? entries.filter((e) => ids.has(e.id)) : filtered
    if (!rows.length) return
    exportCsv(rows)
  }

  if (error) {
    return (
      <div className="saas-content-card border border-rose-500/20 bg-rose-500/5 p-6 text-center" role="alert">
        <p className="font-medium text-[#6d0808]">{error}</p>
        <button type="button" onClick={load} className={`btn-secondary mt-3 px-3 py-1.5 text-xs ${FOCUS_RING}`}>
          Retry
        </button>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.9fr)]" aria-busy="true">
        <div className="saas-content-card h-64 animate-pulse" />
        <div className="saas-content-card h-64 animate-pulse" />
      </div>
    )
  }

  if (!entries.length) {
    return (
      <EmptyState
        title="No changes yet"
        description="Admin settings changes and platform actions will appear here."
        action={
          <button type="button" onClick={load} className={`btn-secondary px-3 py-1.5 text-xs ${FOCUS_RING}`}>
            Refresh
          </button>
        }
      />
    )
  }

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setFilter(t.id)
                setSelectedId('')
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                filter === t.id
                  ? 'bg-[#6d0808] text-[#eeead7]'
                  : 'border border-[#757D6F]/25 bg-white text-[#2D0000] hover:bg-[#eeead7]/50'
              }`}
            >
              {t.label} ({counts[t.id] ?? 0})
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={load} className={`btn-secondary px-3 py-1.5 text-xs ${FOCUS_RING}`}>
            Refresh
          </button>
          <button type="button" onClick={exportRows} className={`btn-primary px-3 py-1.5 text-xs ${FOCUS_RING}`}>
            Export logs
          </button>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by user, action, or details…"
          className={`min-w-[12rem] flex-1 rounded-lg border border-[#757D6F]/30 bg-white px-3 py-2 text-xs font-medium text-[#2D0000] placeholder:text-[#3a2424] ${FOCUS_RING}`}
        />
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className={`rounded-lg border border-[#757D6F]/30 bg-white px-2.5 py-2 text-xs font-semibold text-[#2D0000] ${FOCUS_RING}`}
          aria-label="Filter by action"
        >
          <option value="all">All actions</option>
          {actionOptions.map((a) => (
            <option key={a} value={a}>
              {actionLabel(a)}
            </option>
          ))}
        </select>
      </div>

      <div className="grid min-h-0 grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.9fr)]">
        <ContentCard className="overflow-hidden !p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] text-left text-xs">
              <caption className="sr-only">Audit log entries, newest first</caption>
              <thead className="border-b border-[#757D6F]/20 bg-[#eeead7]/40 text-[10px] uppercase tracking-wide text-[#3a2424]">
                <tr>
                  <th className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      className="accent-[#6d0808]"
                      checked={filtered.length > 0 && checked.size === filtered.length}
                      onChange={toggleAll}
                      aria-label="Select all logs"
                    />
                  </th>
                  <th className="px-3 py-2.5 font-bold">Date &amp; time</th>
                  <th className="px-3 py-2.5 font-bold">User</th>
                  <th className="px-3 py-2.5 font-bold">Action</th>
                  <th className="px-3 py-2.5 font-bold">Target / details</th>
                  <th className="px-3 py-2.5 font-bold">Status</th>
                  <th className="px-3 py-2.5 font-bold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((e) => {
                  const active = (selected?.id || '') === e.id
                  return (
                    <tr
                      key={e.id}
                      onClick={() => setSelectedId(e.id)}
                      className={`cursor-pointer border-b border-[#757D6F]/10 transition ${
                        active ? 'bg-[#6d0808]/[0.07]' : 'hover:bg-[#eeead7]/35'
                      }`}
                    >
                      <td className="px-3 py-2.5" onClick={(ev) => ev.stopPropagation()}>
                        <input
                          type="checkbox"
                          className="accent-[#6d0808]"
                          checked={checked.has(e.id)}
                          onChange={() => toggleCheck(e.id)}
                          aria-label={`Select ${actionLabel(e.action)}`}
                        />
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[#3a2424]">{formatWhen(e.createdAt)}</td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#6d0808] text-[10px] font-bold text-[#eeead7]">
                            {initials(e.actor)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#2D0000]">{displayName(e.actor)}</p>
                            <p className="truncate text-[10px] text-[#3a2424]">
                              {classify(e) === 'admin' ? 'Platform Admin' : classify(e)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-[#2D0000]">{actionLabel(e.action)}</td>
                      <td className="max-w-[14rem] truncate px-3 py-2.5 text-[#3a2424]">
                        {targetLabel(e.target)}
                        {describeMeta(e.meta) !== '-' ? ` · ${describeMeta(e.meta)}` : ''}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusPill tone="success">Success</StatusPill>
                      </td>
                      <td className="px-3 py-2.5" onClick={(ev) => ev.stopPropagation()}>
                        <button
                          type="button"
                          className={`font-bold text-[#6d0808] underline-offset-2 hover:underline ${FOCUS_RING}`}
                          onClick={() => setSelectedId(e.id)}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 ? (
            <p className="p-6 text-center text-sm text-[#3a2424]">No logs match this filter.</p>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#757D6F]/15 bg-[#eeead7]/30 px-3 py-2.5">
            <p className="text-[11px] font-semibold text-[#3a2424]">{checked.size} selected</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!selected}
                onClick={() => selected && setSelectedId(selected.id)}
                className={`rounded-full border border-[#757D6F]/30 bg-white px-3 py-1 text-[11px] font-bold text-[#2D0000] disabled:opacity-40 ${FOCUS_RING}`}
              >
                View details
              </button>
              <button
                type="button"
                onClick={exportRows}
                className={`rounded-full border border-[#6d0808]/30 px-3 py-1 text-[11px] font-bold text-[#6d0808] ${FOCUS_RING}`}
              >
                Export selected
              </button>
            </div>
          </div>
        </ContentCard>

        <aside className="saas-content-card flex flex-col gap-3 p-4">
          {selected ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-[#3a2424]">Log details</p>
                <StatusPill tone="success">Success</StatusPill>
              </div>
              <div>
                <p className="font-[family-name:var(--font-display)] text-base font-extrabold text-[#2D0000]">
                  {actionLabel(selected.action)}
                </p>
                <p className="mt-1 text-xs text-[#3a2424]">
                  {targetLabel(selected.target)}
                  {describeMeta(selected.meta) !== '-' ? ` · ${describeMeta(selected.meta)}` : ''}
                </p>
              </div>
              <dl className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-3">
                  <dt className="text-[#3a2424]">Performed by</dt>
                  <dd className="text-right font-semibold text-[#2D0000]">{selected.actor || '-'}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#3a2424]">Date &amp; time</dt>
                  <dd className="text-right font-semibold text-[#2D0000]">{formatWhen(selected.createdAt)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#3a2424]">Target</dt>
                  <dd className="text-right font-semibold text-[#2D0000]">{targetLabel(selected.target)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#3a2424]">Category</dt>
                  <dd className="text-right">
                    <span className="inline-flex rounded-full border border-[#6d0808]/30 bg-[#6d0808]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#6d0808]">
                      {classify(selected)}
                    </span>
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#3a2424]">Reference ID</dt>
                  <dd className="font-mono text-right font-semibold text-[#2D0000]">{refId(selected.id)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#3a2424]">Details</dt>
                  <dd className="text-right font-semibold text-[#2D0000]">{describeMeta(selected.meta)}</dd>
                </div>
              </dl>
              <div className="mt-2 border-t border-[#757D6F]/15 pt-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-[#3a2424]">Activity</p>
                <ol className="mt-3 space-y-3">
                  <li className="flex gap-3">
                    <span className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#6d0808]" />
                    <div>
                      <p className="text-xs font-semibold text-[#2D0000]">{actionLabel(selected.action)} recorded</p>
                      <p className="text-[10px] text-[#3a2424]">{formatWhen(selected.createdAt)}</p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#5a6b52]" />
                    <div>
                      <p className="text-xs font-semibold text-[#2D0000]">Logged to audit trail</p>
                      <p className="text-[10px] text-[#3a2424]">Values are never stored</p>
                    </div>
                  </li>
                </ol>
              </div>
            </>
          ) : (
            <EmptyState title="Select a log" description="Choose a row to inspect details." />
          )}
        </aside>
      </div>
    </>
  )
}

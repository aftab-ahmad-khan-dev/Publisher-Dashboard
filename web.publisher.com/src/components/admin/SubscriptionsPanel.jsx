import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PLAN_META } from '../../lib/plans'
import { cancelAdminSubscription } from '../../lib/backendApi'
import { showToast } from '../../lib/toast'
import ToggleSwitch from '../ToggleSwitch'
import { EmptyState, StatusPill, ContentCard } from '../PageShell'
import { FOCUS_RING, formatWhen } from './adminUi'
import useAdminAccess from './useAdminAccess'

const CYCLE_DAYS = 30

function initialsOf(name) {
  return String(name || '?')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function planBadgeClass(planId) {
  if (planId === 'pro') return 'border-[#6d0808]/30 bg-[#6d0808]/10 text-[#6d0808]'
  if (planId === 'growth') return 'border-[#757D6F]/35 bg-[#eeead7] text-[#2D0000]'
  if (planId === 'starter') return 'border-[#757D6F]/30 bg-white text-[#2D0000]'
  return 'border-[#757D6F]/20 bg-[#F7F7F7] text-[#3a2424]'
}

function planAmount(planId) {
  const price = PLAN_META[planId]?.price
  if (price == null) return '—'
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(price)
  } catch {
    return `$${Number(price).toFixed(2)}`
  }
}

function cycleEnd(activatedAt) {
  if (!activatedAt) return null
  const start = new Date(activatedAt)
  if (Number.isNaN(start.getTime())) return null
  const end = new Date(start)
  end.setDate(end.getDate() + CYCLE_DAYS)
  return end
}

/** Derive Design lifecycle: active | expiring | expired | cancelled | pending */
function lifecycle(s) {
  const st = String(s.status || '').toLowerCase()
  if (st === 'rejected' || st === 'cancelled') return 'cancelled'
  if (st === 'pending') return 'pending'
  if (st === 'unpaid' || st === 'none' || !st) {
    const end = cycleEnd(s.activatedAt)
    if (end && end < new Date()) return 'expired'
    return 'inactive'
  }
  if (st === 'active') {
    const end = cycleEnd(s.activatedAt)
    if (!end) return 'active'
    const days = Math.ceil((end - Date.now()) / 86400000)
    if (days < 0) return 'expired'
    if (days <= 7) return 'expiring'
    return 'active'
  }
  return st || 'inactive'
}

function lifeTone(life) {
  if (life === 'active') return 'success'
  if (life === 'expiring' || life === 'pending') return 'warn'
  if (life === 'expired' || life === 'cancelled') return 'danger'
  return 'muted'
}

function lifeLabel(life) {
  if (life === 'expiring') return 'Expiring'
  if (life === 'inactive') return 'Inactive'
  return life.charAt(0).toUpperCase() + life.slice(1)
}

function daysLeftText(activatedAt) {
  const end = cycleEnd(activatedAt)
  if (!end) return null
  const days = Math.ceil((end - Date.now()) / 86400000)
  if (days < 0) return `${Math.abs(days)}d overdue`
  return `${days}d left`
}

/** Subscriptions table + detail drawer (Design admin-04, maroon). */
export default function SubscriptionsPanel({ signups, onChanged }) {
  const access = useAdminAccess()
  const canManage = access.canCta('activate_plan') || access.canCta('approve_payment')
  const canCancel = access.canCta('cancel_subscription')
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [planFilter, setPlanFilter] = useState('all')
  const [selectedId, setSelectedId] = useState(signups[0]?.id || '')
  const [checked, setChecked] = useState(() => new Set())
  const [busyCancel, setBusyCancel] = useState(false)

  const enriched = useMemo(
    () =>
      (signups || []).map((s) => ({
        ...s,
        life: lifecycle(s),
        endAt: cycleEnd(s.activatedAt),
      })),
    [signups],
  )

  const counts = useMemo(() => {
    const c = { all: enriched.length, active: 0, expiring: 0, expired: 0, cancelled: 0, pending: 0 }
    for (const s of enriched) {
      if (s.life in c) c[s.life] += 1
    }
    return c
  }, [enriched])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return enriched.filter((s) => {
      if (filter !== 'all' && s.life !== filter) return false
      if (planFilter !== 'all' && (s.plan || 'none') !== planFilter) return false
      if (!q) return true
      return (
        String(s.name || '').toLowerCase().includes(q) ||
        String(s.email || '').toLowerCase().includes(q) ||
        String(s.workspaceId || '').toLowerCase().includes(q) ||
        String(s.id || '').toLowerCase().includes(q) ||
        String(s.plan || '').toLowerCase().includes(q)
      )
    })
  }, [enriched, filter, query, planFilter])

  const selected = filtered.find((s) => s.id === selectedId) || filtered[0] || null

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
    else setChecked(new Set(filtered.map((s) => s.id)))
  }

  if (!signups.length) {
    return (
      <EmptyState title="No subscriptions yet" description="Plan activations will appear here." />
    )
  }

  const filters = [
    { id: 'all', label: `All (${counts.all})` },
    { id: 'active', label: `Active (${counts.active})` },
    { id: 'expiring', label: `Expiring (${counts.expiring})` },
    { id: 'expired', label: `Expired (${counts.expired})` },
    { id: 'cancelled', label: `Cancelled (${counts.cancelled})` },
  ]

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setFilter(f.id)
                setSelectedId('')
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                filter === f.id
                  ? 'bg-[#6d0808] text-[#eeead7]'
                  : 'border border-[#757D6F]/25 bg-white text-[#2D0000] hover:bg-[#eeead7]/50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <Link
          to="/admin/payments"
          className={`rounded-full bg-[#6d0808] px-3 py-1.5 text-xs font-bold text-[#eeead7] ${FOCUS_RING}`}
        >
          Review payments
        </Link>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by user, email, ID or plan…"
          className={`min-w-[12rem] flex-1 rounded-lg border border-[#757D6F]/30 bg-white px-3 py-2 text-xs font-medium text-[#2D0000] placeholder:text-[#3a2424] ${FOCUS_RING}`}
        />
        <select
          value={planFilter}
          onChange={(e) => setPlanFilter(e.target.value)}
          className={`rounded-lg border border-[#757D6F]/30 bg-white px-2.5 py-2 text-xs font-semibold text-[#2D0000] ${FOCUS_RING}`}
          aria-label="Filter by plan"
        >
          <option value="all">All plans</option>
          <option value="starter">Starter</option>
          <option value="growth">Growth</option>
          <option value="pro">Pro</option>
          <option value="none">No plan</option>
        </select>
      </div>

      <div className="grid min-h-0 grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.9fr)]">
        <ContentCard className="overflow-hidden !p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[48rem] text-left text-xs">
              <thead className="border-b border-[#757D6F]/20 bg-[#eeead7]/40 text-[10px] uppercase tracking-wide text-[#3a2424]">
                <tr>
                  <th className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      className="accent-[#6d0808]"
                      checked={filtered.length > 0 && checked.size === filtered.length}
                      onChange={toggleAll}
                      aria-label="Select all subscriptions"
                    />
                  </th>
                  <th className="px-3 py-2.5 font-bold">User / Email</th>
                  <th className="px-3 py-2.5 font-bold">Plan</th>
                  <th className="px-3 py-2.5 font-bold">Status</th>
                  <th className="px-3 py-2.5 font-bold">Start</th>
                  <th className="px-3 py-2.5 font-bold">End</th>
                  <th className="px-3 py-2.5 font-bold">Auto-renew</th>
                  <th className="px-3 py-2.5 font-bold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => {
                  const active = (selected?.id || '') === s.id
                  const autoOn = s.life === 'active' || s.life === 'expiring'
                  return (
                    <tr
                      key={s.id}
                      onClick={() => setSelectedId(s.id)}
                      className={`cursor-pointer border-b border-[#757D6F]/10 transition ${
                        active ? 'bg-[#6d0808]/[0.07]' : 'hover:bg-[#eeead7]/35'
                      }`}
                    >
                      <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          className="accent-[#6d0808]"
                          checked={checked.has(s.id)}
                          onChange={() => toggleCheck(s.id)}
                          aria-label={`Select ${s.name || s.email}`}
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          {s.imageUrl ? (
                            <img src={s.imageUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
                          ) : (
                            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#6d0808] text-[10px] font-bold text-[#eeead7]">
                              {initialsOf(s.name || s.email)}
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#2D0000]">{s.name || '—'}</p>
                            <p className="truncate text-[10px] text-[#3a2424]">{s.email || s.workspaceId}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${planBadgeClass(s.plan)}`}
                        >
                          {PLAN_META[s.plan]?.name || s.plan || 'None'}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusPill tone={lifeTone(s.life)}>{lifeLabel(s.life)}</StatusPill>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[#3a2424]">
                        {formatWhen(s.activatedAt || s.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[#3a2424]">
                        {s.endAt
                          ? s.endAt.toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })
                          : '—'}
                      </td>
                      <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                        <ToggleSwitch
                          id={`sub-auto-${s.id}`}
                          checked={autoOn}
                          disabled
                          size="sm"
                          onChange={() => {}}
                        />
                      </td>
                      <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className={`font-bold text-[#6d0808] underline-offset-2 hover:underline ${FOCUS_RING}`}
                          onClick={() => setSelectedId(s.id)}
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
            <p className="p-6 text-center text-sm text-[#3a2424]">No subscriptions in this filter.</p>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#757D6F]/15 bg-[#eeead7]/30 px-3 py-2.5">
            <p className="text-[11px] font-semibold text-[#3a2424]">{checked.size} selected</p>
            <p className="text-[11px] text-[#3a2424]">
              {filtered.length} shown · activate via Payments
            </p>
          </div>
        </ContentCard>

        <aside className="saas-content-card flex flex-col gap-3 p-4">
          {selected ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-[#3a2424]">
                  Subscription details
                </p>
                <StatusPill tone={lifeTone(selected.life)}>{lifeLabel(selected.life)}</StatusPill>
              </div>
              <div className="flex items-start gap-3">
                {selected.imageUrl ? (
                  <img src={selected.imageUrl} alt="" className="h-12 w-12 rounded-full object-cover" />
                ) : (
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#6d0808] text-sm font-bold text-[#eeead7]">
                    {initialsOf(selected.name || selected.email)}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="font-[family-name:var(--font-display)] text-base font-extrabold text-[#2D0000]">
                    {selected.name || 'Subscriber'}
                  </p>
                  <p className="truncate text-xs text-[#3a2424]">{selected.email || selected.workspaceId}</p>
                </div>
              </div>

              <dl className="space-y-2 text-xs">
                <div>
                  <dt className="font-bold uppercase tracking-wide text-[#3a2424]">Subscription ID</dt>
                  <dd className="mt-0.5 break-all font-mono text-[11px] font-semibold text-[#2D0000]">
                    {selected.workspaceId || selected.id}
                  </dd>
                </div>
                <div>
                  <dt className="font-bold uppercase tracking-wide text-[#3a2424]">Plan</dt>
                  <dd className="mt-0.5 font-semibold text-[#2D0000]">
                    {PLAN_META[selected.plan]?.name || selected.plan || 'None'} · {planAmount(selected.plan)}
                  </dd>
                </div>
                <div>
                  <dt className="font-bold uppercase tracking-wide text-[#3a2424]">Start</dt>
                  <dd className="mt-0.5 font-semibold text-[#2D0000]">
                    {formatWhen(selected.activatedAt || selected.createdAt)}
                  </dd>
                </div>
                <div>
                  <dt className="font-bold uppercase tracking-wide text-[#3a2424]">End</dt>
                  <dd className="mt-0.5 font-semibold text-[#2D0000]">
                    {selected.endAt
                      ? `${selected.endAt.toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}${daysLeftText(selected.activatedAt) ? ` · ${daysLeftText(selected.activatedAt)}` : ''}`
                      : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="font-bold uppercase tracking-wide text-[#3a2424]">Auto-renew</dt>
                  <dd className="mt-0.5 font-semibold text-[#2D0000]">
                    {selected.life === 'active' || selected.life === 'expiring' ? 'On' : 'Off'}
                    <span className="ml-1 text-[10px] font-semibold text-[#3a2424]">(display only)</span>
                  </dd>
                </div>
                <div>
                  <dt className="font-bold uppercase tracking-wide text-[#3a2424]">Payment method</dt>
                  <dd className="mt-0.5 font-semibold text-[#2D0000]">Bank transfer</dd>
                </div>
              </dl>

              <div className="mt-auto flex flex-col gap-2">
                {canManage ? (
                  <>
                    <Link to="/admin/payments" className={`btn-primary px-3 py-2.5 text-center text-xs ${FOCUS_RING}`}>
                      Review payment / change plan
                    </Link>
                    <Link
                      to="/admin/payments"
                      className={`rounded-xl border border-[#6d0808]/30 px-3 py-2 text-center text-xs font-bold text-[#6d0808] ${FOCUS_RING}`}
                    >
                      Extend via receipt
                    </Link>
                  </>
                ) : (
                  <p className="rounded-xl border border-[#757D6F]/20 bg-[#eeead7]/40 px-3 py-2 text-xs font-semibold text-[#3a2424]">
                    View only. Plan changes need the subscriptions or payments permission.
                  </p>
                )}
                {canCancel && selected.life !== 'cancelled' && selected.workspaceId ? (
                  <button
                    type="button"
                    disabled={busyCancel}
                    onClick={async () => {
                      const ok = window.confirm(
                        `Cancel subscription for ${selected.email || selected.workspaceId}? Their plan access will end immediately.`,
                      )
                      if (!ok) return
                      setBusyCancel(true)
                      try {
                        await cancelAdminSubscription(selected.workspaceId, selected.email || '')
                        showToast('Subscription cancelled')
                        await onChanged?.()
                      } catch (err) {
                        showToast(err.message || 'Cancel failed', 'error')
                      } finally {
                        setBusyCancel(false)
                      }
                    }}
                    className={`rounded-xl border border-rose-500/40 bg-rose-500/5 px-3 py-2.5 text-xs font-bold text-rose-800 disabled:opacity-50 ${FOCUS_RING}`}
                  >
                    {busyCancel ? 'Cancelling…' : 'Cancel subscription'}
                  </button>
                ) : null}
                {selected.email ? (
                  <a
                    href={`mailto:${encodeURIComponent(selected.email)}?subject=${encodeURIComponent('Publisher Suite subscription')}`}
                    className={`rounded-xl border border-[#757D6F]/30 px-3 py-2 text-center text-xs font-bold text-[#2D0000] ${FOCUS_RING}`}
                  >
                    Email subscriber
                  </a>
                ) : null}
              </div>
            </>
          ) : (
            <EmptyState title="Select a subscription" description="Pick a row to inspect plan details." />
          )}
        </aside>
      </div>
    </>
  )
}

export function subscriptionKpis(signups) {
  const list = signups || []
  let active = 0
  let expiring = 0
  let expired = 0
  let cancelled = 0
  for (const s of list) {
    const life = lifecycle(s)
    if (life === 'active') active += 1
    else if (life === 'expiring') expiring += 1
    else if (life === 'expired') expired += 1
    else if (life === 'cancelled') cancelled += 1
  }
  return {
    total: list.length,
    active: active + expiring,
    expiring,
    expired,
    cancelled,
  }
}

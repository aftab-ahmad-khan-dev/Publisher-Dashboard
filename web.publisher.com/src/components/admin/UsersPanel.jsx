import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PLAN_META } from '../../lib/plans'
import { cancelAdminSubscription } from '../../lib/backendApi'
import { showToast } from '../../lib/toast'
import { EmptyState, StatusPill, ContentCard } from '../PageShell'
import { FOCUS_RING, formatWhen } from './adminUi'
import useAdminAccess from './useAdminAccess'

function initialsOf(name) {
  return String(name || '?')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function userStatus(u) {
  const st = u.subscription?.status
  if (st === 'pending') return 'pending'
  if (st === 'active' || u.hasApiConfig) return 'active'
  if (st === 'rejected' || st === 'cancelled') return 'inactive'
  return 'inactive'
}

function statusTone(status) {
  if (status === 'active') return 'success'
  if (status === 'pending') return 'warn'
  if (status === 'suspended') return 'danger'
  return 'muted'
}

function planBadgeClass(planId) {
  if (planId === 'pro') return 'border-[#6d0808]/30 bg-[#6d0808]/10 text-[#6d0808]'
  if (planId === 'growth') return 'border-[#757D6F]/35 bg-[#eeead7] text-[#2D0000]'
  if (planId === 'starter') return 'border-[#757D6F]/30 bg-white text-[#2D0000]'
  return 'border-[#757D6F]/20 bg-[#F7F7F7] text-[#3a2424]'
}

function renewalLabel(sub) {
  if (!sub?.activatedAt || sub.status !== 'active') return { text: '—', tone: 'muted' }
  const start = new Date(sub.activatedAt)
  if (Number.isNaN(start.getTime())) return { text: '—', tone: 'muted' }
  const end = new Date(start)
  end.setDate(end.getDate() + 30)
  const days = Math.ceil((end - Date.now()) / 86400000)
  const when = end.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  if (days < 0) return { text: `${when} · expired`, tone: 'danger' }
  if (days <= 7) return { text: `${when} · ${days}d left`, tone: 'warn' }
  return { text: `${when} · ${days}d left`, tone: 'success' }
}

function UsageBar({ label, value, max }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-[#2D0000]">{label}</span>
        <span className="tabular-nums text-[#3a2424]">
          {value}/{max}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[#eeead7]">
        <span className="block h-full rounded-full bg-[#6d0808]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function connectedCount(connections) {
  return Object.values(connections || {}).filter(Boolean).length
}

/** Users table + detail drawer (Design admin-03, maroon). */
export default function UsersPanel({ users, onChanged }) {
  const access = useAdminAccess()
  const canManagePlan = access.canCta('activate_plan') || access.canCta('approve_payment')
  const canCancel = access.canCta('cancel_subscription')
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [planFilter, setPlanFilter] = useState('all')
  const [selectedId, setSelectedId] = useState(users[0]?.id || '')
  const [checked, setChecked] = useState(() => new Set())
  const [busyCancel, setBusyCancel] = useState(false)

  const counts = useMemo(() => {
    let active = 0
    let pending = 0
    let inactive = 0
    for (const u of users) {
      const s = userStatus(u)
      if (s === 'active') active += 1
      else if (s === 'pending') pending += 1
      else inactive += 1
    }
    return { all: users.length, active, pending, suspended: 0, inactive }
  }, [users])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return users.filter((u) => {
      const status = userStatus(u)
      if (filter === 'active' && status !== 'active') return false
      if (filter === 'pending' && status !== 'pending') return false
      if (filter === 'suspended' && status !== 'suspended') return false
      if (filter === 'inactive' && status !== 'inactive') return false
      if (planFilter !== 'all' && (u.subscription?.plan || 'none') !== planFilter) return false
      if (!q) return true
      return (
        String(u.name || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q) ||
        String(u.workspaceId || '').toLowerCase().includes(q) ||
        String(u.id || '').toLowerCase().includes(q)
      )
    })
  }, [users, filter, query, planFilter])

  const selected = filtered.find((u) => u.id === selectedId) || filtered[0] || null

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
    else setChecked(new Set(filtered.map((u) => u.id)))
  }

  if (!users.length) {
    return <EmptyState title="No users found" description="Registered accounts will appear here." />
  }

  const filters = [
    { id: 'all', label: `All · ${counts.all}` },
    { id: 'active', label: `Active · ${counts.active}` },
    { id: 'pending', label: `Pending · ${counts.pending}` },
    { id: 'inactive', label: `Inactive · ${counts.inactive}` },
  ]

  return (
    <>
      <div className="mb-3 overflow-hidden rounded-[var(--radius-md)] border border-[#757D6F]/20 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#757D6F]/15 bg-[#eeead7]/35 px-3 py-2.5 sm:px-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#3a2424]">Directory</p>
            <p className="text-sm font-bold text-[#2D0000]">User accounts</p>
          </div>
          <Link
            to="/admin/payments"
            className={`inline-flex items-center rounded-md bg-[#6d0808] px-3 py-2 text-xs font-bold text-[#eeead7] transition hover:bg-[#2D0000] ${FOCUS_RING}`}
          >
            Review payments
          </Link>
        </div>

        <div className="flex flex-col gap-3 px-3 py-3 sm:px-4">
          <div
            className="inline-flex w-full flex-wrap gap-0.5 rounded-md border border-[#757D6F]/20 bg-[#F7F7F7] p-0.5 sm:w-auto"
            role="tablist"
            aria-label="Filter users by status"
          >
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => {
                  setFilter(f.id)
                  setSelectedId('')
                }}
                className={`rounded-[5px] px-3 py-1.5 text-xs font-semibold transition ${
                  filter === f.id
                    ? 'bg-[#6d0808] text-[#eeead7] shadow-sm'
                    : 'text-[#2D0000] hover:bg-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-[14rem] flex-1">
              <span className="sr-only">Search users</span>
              <svg
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#3a2424]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
                aria-hidden
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 18a7 7 0 100-14 7 7 0 000 14z" />
              </svg>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, email, or workspace ID"
                className={`w-full rounded-md border border-[#757D6F]/30 bg-white py-2 pl-8 pr-3 text-xs font-medium text-[#2D0000] placeholder:text-[#3a2424]/70 ${FOCUS_RING}`}
              />
            </label>
            <select
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value)}
              className={`rounded-md border border-[#757D6F]/30 bg-white px-2.5 py-2 text-xs font-semibold text-[#2D0000] ${FOCUS_RING}`}
              aria-label="Filter by plan"
            >
              <option value="all">All plans</option>
              <option value="starter">Starter</option>
              <option value="growth">Growth</option>
              <option value="pro">Pro</option>
              <option value="none">No plan</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid min-h-0 grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.9fr)]">
        <ContentCard className="overflow-hidden !p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-left text-xs">
              <thead className="border-b border-[#757D6F]/20 bg-[#eeead7]/40 text-[10px] uppercase tracking-wide text-[#3a2424]">
                <tr>
                  <th className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      className="accent-[#6d0808]"
                      checked={filtered.length > 0 && checked.size === filtered.length}
                      onChange={toggleAll}
                      aria-label="Select all users"
                    />
                  </th>
                  <th className="px-3 py-2.5 font-bold">User</th>
                  <th className="px-3 py-2.5 font-bold">Email</th>
                  <th className="px-3 py-2.5 font-bold">Plan</th>
                  <th className="px-3 py-2.5 font-bold">Status</th>
                  <th className="px-3 py-2.5 font-bold">Joined</th>
                  <th className="px-3 py-2.5 font-bold">Renewal</th>
                  <th className="px-3 py-2.5 font-bold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => {
                  const active = (selected?.id || '') === u.id
                  const status = userStatus(u)
                  const planId = u.subscription?.plan || 'none'
                  const renewal = renewalLabel(u.subscription)
                  return (
                    <tr
                      key={u.id}
                      onClick={() => setSelectedId(u.id)}
                      className={`cursor-pointer border-b border-[#757D6F]/10 transition ${
                        active ? 'bg-[#6d0808]/[0.07]' : 'hover:bg-[#eeead7]/35'
                      }`}
                    >
                      <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          className="accent-[#6d0808]"
                          checked={checked.has(u.id)}
                          onChange={() => toggleCheck(u.id)}
                          aria-label={`Select ${u.name || u.email}`}
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          {u.imageUrl ? (
                            <img src={u.imageUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
                          ) : (
                            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#6d0808] text-[10px] font-bold text-[#eeead7]">
                              {initialsOf(u.name)}
                            </span>
                          )}
                          <span className="font-semibold text-[#2D0000]">{u.name || '—'}</span>
                        </div>
                      </td>
                      <td className="max-w-[12rem] truncate px-3 py-2.5 text-[#3a2424]">{u.email || '—'}</td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${planBadgeClass(planId)}`}
                        >
                          {PLAN_META[planId]?.name || planId}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusPill tone={statusTone(status)}>{status}</StatusPill>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[#3a2424]">{formatWhen(u.createdAt)}</td>
                      <td
                        className={`whitespace-nowrap px-3 py-2.5 font-semibold ${
                          renewal.tone === 'danger'
                            ? 'text-[#6d0808]'
                            : renewal.tone === 'warn'
                              ? 'text-amber-800'
                              : 'text-[#3a2424]'
                        }`}
                      >
                        {renewal.text}
                      </td>
                      <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className={`font-bold text-[#6d0808] underline-offset-2 hover:underline ${FOCUS_RING}`}
                          onClick={() => setSelectedId(u.id)}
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
            <p className="p-6 text-center text-sm text-[#3a2424]">No users match this filter.</p>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#757D6F]/15 bg-[#eeead7]/30 px-3 py-2.5">
            <p className="text-[11px] font-semibold text-[#3a2424]">{checked.size} selected</p>
            <p className="text-[11px] text-[#3a2424]">
              {filtered.length} shown · bulk actions use Payments for plan changes
            </p>
          </div>
        </ContentCard>

        <aside className="saas-content-card flex flex-col gap-3 !p-0 overflow-hidden">
          {selected ? (
            <>
              <div className="border-b border-[#757D6F]/15 bg-[#eeead7]/35 px-4 py-3">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#3a2424]">User details</p>
                  <StatusPill tone={statusTone(userStatus(selected))}>{userStatus(selected)}</StatusPill>
                </div>
                <div className="flex items-start gap-3">
                  {selected.imageUrl ? (
                    <img src={selected.imageUrl} alt="" className="h-11 w-11 rounded-full object-cover ring-2 ring-white" />
                  ) : (
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#6d0808] text-sm font-bold text-[#eeead7] ring-2 ring-white">
                      {initialsOf(selected.name)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="font-[family-name:var(--font-display)] text-base font-bold tracking-tight text-[#2D0000]">
                      {selected.name || 'User'}
                    </p>
                    <p className="truncate text-xs font-medium text-[#3a2424]">{selected.email || '—'}</p>
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-3 px-4 pb-4">

              <dl className="space-y-2 text-xs">
                <div>
                  <dt className="font-bold uppercase tracking-wide text-[#3a2424]">User / workspace ID</dt>
                  <dd className="mt-0.5 break-all font-mono text-[11px] font-semibold text-[#2D0000]">
                    {selected.workspaceId || selected.id}
                  </dd>
                </div>
                <div>
                  <dt className="font-bold uppercase tracking-wide text-[#3a2424]">Role</dt>
                  <dd className="mt-0.5">
                    <span className="inline-flex rounded-full border border-[#6d0808]/25 bg-[#6d0808]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[#6d0808]">
                      User
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="font-bold uppercase tracking-wide text-[#3a2424]">Plan</dt>
                  <dd className="mt-0.5 font-semibold text-[#2D0000]">
                    {PLAN_META[selected.subscription?.plan]?.name || selected.subscription?.plan || 'None'}
                  </dd>
                </div>
                <div>
                  <dt className="font-bold uppercase tracking-wide text-[#3a2424]">Joined</dt>
                  <dd className="mt-0.5 font-semibold text-[#2D0000]">{formatWhen(selected.createdAt)}</dd>
                </div>
                <div>
                  <dt className="font-bold uppercase tracking-wide text-[#3a2424]">Expiry / renewal</dt>
                  <dd className="mt-0.5 font-semibold text-[#2D0000]">{renewalLabel(selected.subscription).text}</dd>
                </div>
                <div>
                  <dt className="font-bold uppercase tracking-wide text-[#3a2424]">Last login</dt>
                  <dd className="mt-0.5 font-semibold text-[#2D0000]">
                    {formatWhen(selected.lastSignInAt || selected.lastActiveAt)}
                  </dd>
                </div>
              </dl>

              <div>
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[#3a2424]">Usage overview</p>
                <div className="space-y-2.5">
                  <UsageBar label="Posts published" value={selected.stats?.published || 0} max={50} />
                  <UsageBar label="Scheduled" value={selected.stats?.scheduled || 0} max={50} />
                  <UsageBar label="Drafts" value={selected.stats?.drafts || 0} max={50} />
                  <UsageBar label="Connected accounts" value={connectedCount(selected.connections)} max={8} />
                </div>
              </div>

              <div className="mt-auto flex flex-col gap-2 pt-1">
                {canManagePlan ? (
                  <>
                    <Link
                      to="/admin/payments"
                      className={`btn-primary px-3 py-2.5 text-center text-xs ${FOCUS_RING}`}
                    >
                      Review payment / change plan
                    </Link>
                    <Link
                      to="/admin/subscriptions"
                      className={`rounded-md border border-[#6d0808]/30 px-3 py-2 text-center text-xs font-bold text-[#6d0808] ${FOCUS_RING}`}
                    >
                      Open subscriptions
                    </Link>
                  </>
                ) : (
                  <p className="rounded-md border border-[#757D6F]/20 bg-[#eeead7]/40 px-3 py-2 text-xs font-semibold text-[#3a2424]">
                    View only. Plan changes need subscriptions or payments permission.
                  </p>
                )}
                {canCancel &&
                selected.workspaceId &&
                selected.subscription?.status !== 'cancelled' &&
                selected.subscription?.status !== 'unpaid' &&
                selected.subscription?.plan &&
                selected.subscription?.plan !== 'none' ? (
                  <button
                    type="button"
                    disabled={busyCancel}
                    onClick={async () => {
                      const ok = window.confirm(
                        `Cancel subscription for ${selected.email || selected.workspaceId}? Plan access ends immediately.`,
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
                    className={`rounded-md border border-rose-500/40 bg-rose-500/5 px-3 py-2.5 text-xs font-bold text-rose-800 disabled:opacity-50 ${FOCUS_RING}`}
                  >
                    {busyCancel ? 'Cancelling…' : 'Cancel subscription'}
                  </button>
                ) : null}
                {selected.email ? (
                  <a
                    href={`mailto:${encodeURIComponent(selected.email)}?subject=${encodeURIComponent('Publisher Suite account')}`}
                    className={`rounded-md border border-[#757D6F]/30 px-3 py-2 text-center text-xs font-bold text-[#2D0000] ${FOCUS_RING}`}
                  >
                    Email user
                  </a>
                ) : null}
              </div>
              </div>
            </>
          ) : (
            <div className="p-4">
              <EmptyState title="Select a user" description="Pick a row to inspect workspace details." />
            </div>
          )}
        </aside>
      </div>
    </>
  )
}

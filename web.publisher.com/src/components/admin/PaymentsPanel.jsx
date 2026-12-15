import { useEffect, useMemo, useState } from 'react'
import { activateAdminPayment, rejectAdminPayment } from '../../lib/backendApi'
import { PLAN_META } from '../../lib/plans'
import { showToast } from '../../lib/toast'
import { EmptyState, StatusPill, ContentCard } from '../PageShell'
import { FOCUS_RING, formatWhen } from './adminUi'
import useAdminAccess from './useAdminAccess'

function ReceiptDialog({ url, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Payment receipt"
    >
      <div
        className="max-h-[90vh] max-w-3xl overflow-auto rounded-xl border border-[#757D6F]/25 bg-[#eeead7] p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <img src={url} alt="Payment receipt" className="max-h-[75vh] w-full object-contain" />
        <div className="mt-3 flex items-center justify-between gap-3">
          <a href={url} target="_blank" rel="noreferrer" className={`text-sm font-semibold text-[#6d0808] underline ${FOCUS_RING}`}>
            Open original
          </a>
          <button type="button" autoFocus onClick={onClose} className={`btn-secondary px-3 py-1.5 text-xs ${FOCUS_RING}`}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

function statusTone(status) {
  if (status === 'pending') return 'warn'
  if (status === 'rejected') return 'danger'
  if (status === 'approved' || status === 'active') return 'success'
  return 'muted'
}

function statusLabel(status) {
  if (status === 'pending') return 'Pending'
  if (status === 'rejected') return 'Rejected'
  if (status === 'approved' || status === 'active') return 'Approved'
  return status || '—'
}

function receiptCode(id) {
  const raw = String(id || '')
  return `RCPT-${raw.slice(-5).toUpperCase()}`
}

function initials(email) {
  const s = String(email || '?').trim()
  const name = s.split('@')[0] || '?'
  return name.slice(0, 2).toUpperCase()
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

function planBadgeClass(planId) {
  if (planId === 'pro') return 'border-[#6d0808]/30 bg-[#6d0808]/10 text-[#6d0808]'
  if (planId === 'growth') return 'border-[#757D6F]/35 bg-[#eeead7] text-[#2D0000]'
  return 'border-[#757D6F]/25 bg-white text-[#3a2424]'
}

/** Receipt approvals: filters, table, detail drawer (Design admin-05, maroon). */
export default function PaymentsPanel({ payments, onChanged, canWrite: canWriteProp }) {
  const access = useAdminAccess()
  const canWrite = canWriteProp ?? access.canCta('approve_payment')
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [planFilter, setPlanFilter] = useState('all')
  const [selectedId, setSelectedId] = useState(payments[0]?.id || '')
  const [checked, setChecked] = useState(() => new Set())
  const [receiptPreview, setReceiptPreview] = useState(null)
  const [busyId, setBusyId] = useState('')

  const counts = useMemo(() => {
    const pending = payments.filter((p) => p.status === 'pending').length
    const approved = payments.filter((p) => p.status === 'approved' || p.status === 'active').length
    const rejected = payments.filter((p) => p.status === 'rejected').length
    return { all: payments.length, pending, approved, rejected }
  }, [payments])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return payments.filter((p) => {
      if (filter === 'pending' && p.status !== 'pending') return false
      if (filter === 'approved' && p.status !== 'approved' && p.status !== 'active') return false
      if (filter === 'rejected' && p.status !== 'rejected') return false
      if (planFilter !== 'all' && p.planRequested !== planFilter) return false
      if (!q) return true
      const hay = [p.id, p.userEmail, p.workspaceId, p.planRequested, p.note, p.bankMethod]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
  }, [payments, filter, query, planFilter])

  const selected = filtered.find((p) => p.id === selectedId) || filtered[0] || null

  const onActivate = async (id) => {
    setBusyId(id)
    try {
      await activateAdminPayment(id)
      showToast('Plan activated, welcome email sent')
      await onChanged()
    } catch (err) {
      showToast(err.message || 'Activate failed', 'error')
    } finally {
      setBusyId('')
    }
  }

  const onReject = async (id) => {
    const reason = window.prompt('Optional reject reason') || ''
    setBusyId(id)
    try {
      await rejectAdminPayment(id, reason)
      showToast('Payment rejected')
      await onChanged()
    } catch (err) {
      showToast(err.message || 'Reject failed', 'error')
    } finally {
      setBusyId('')
    }
  }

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
    else setChecked(new Set(filtered.map((p) => p.id)))
  }

  const runBulk = async (action) => {
    const ids = [...checked]
    if (!ids.length) return
    for (const id of ids) {
      if (action === 'activate') await onActivate(id)
      else await onReject(id)
    }
    setChecked(new Set())
  }

  if (payments.length === 0) {
    return <EmptyState title="No payments" description="Receipt submissions will appear here for activation." />
  }

  const filters = [
    { id: 'all', label: `All receipts (${counts.all})` },
    { id: 'pending', label: `Pending (${counts.pending})` },
    { id: 'approved', label: `Approved (${counts.approved})` },
    { id: 'rejected', label: `Rejected (${counts.rejected})` },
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
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search receipts…"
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
        </select>
      </div>

      <div className="grid min-h-0 grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.9fr)]">
        <ContentCard className="overflow-hidden !p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] text-left text-xs">
              <thead className="border-b border-[#757D6F]/20 bg-[#eeead7]/40 text-[10px] uppercase tracking-wide text-[#3a2424]">
                <tr>
                  <th className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      className="accent-[#6d0808]"
                      checked={filtered.length > 0 && checked.size === filtered.length}
                      onChange={toggleAll}
                      aria-label="Select all receipts"
                    />
                  </th>
                  <th className="px-3 py-2.5 font-bold">Receipt ID</th>
                  <th className="px-3 py-2.5 font-bold">User / Email</th>
                  <th className="px-3 py-2.5 font-bold">Plan</th>
                  <th className="px-3 py-2.5 font-bold">Amount</th>
                  <th className="px-3 py-2.5 font-bold">Date</th>
                  <th className="px-3 py-2.5 font-bold">Status</th>
                  <th className="px-3 py-2.5 font-bold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const active = (selected?.id || '') === p.id
                  const planId = p.planRequested
                  return (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedId(p.id)}
                      className={`cursor-pointer border-b border-[#757D6F]/10 transition ${
                        active ? 'bg-[#6d0808]/[0.07]' : 'hover:bg-[#eeead7]/35'
                      }`}
                    >
                      <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          className="accent-[#6d0808]"
                          checked={checked.has(p.id)}
                          onChange={() => toggleCheck(p.id)}
                          aria-label={`Select ${receiptCode(p.id)}`}
                        />
                      </td>
                      <td className="px-3 py-2.5 font-bold tabular-nums text-[#2D0000]">{receiptCode(p.id)}</td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#6d0808] text-[10px] font-bold text-[#eeead7]">
                            {initials(p.userEmail)}
                          </span>
                          <span className="min-w-0 truncate font-semibold text-[#2D0000]">
                            {p.userEmail || p.workspaceId || '—'}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${planBadgeClass(planId)}`}
                        >
                          {PLAN_META[planId]?.name || planId || '—'}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 tabular-nums font-semibold text-[#2D0000]">
                        {planAmount(planId)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[#3a2424]">{formatWhen(p.createdAt)}</td>
                      <td className="px-3 py-2.5">
                        <StatusPill tone={statusTone(p.status)}>{statusLabel(p.status)}</StatusPill>
                      </td>
                      <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className={`font-bold text-[#6d0808] underline-offset-2 hover:underline ${FOCUS_RING}`}
                          onClick={() => setSelectedId(p.id)}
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
            <p className="p-6 text-center text-sm text-[#3a2424]">No receipts in this filter.</p>
          ) : null}

          {canWrite ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#757D6F]/15 bg-[#eeead7]/30 px-3 py-2.5">
              <p className="text-[11px] font-semibold text-[#3a2424]">{checked.size} selected</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!checked.size || busyId}
                  onClick={() => runBulk('activate')}
                  className={`rounded-full bg-[#6d0808] px-3 py-1.5 text-[11px] font-bold text-[#eeead7] disabled:opacity-40 ${FOCUS_RING}`}
                >
                  Approve
                </button>
                <button
                  type="button"
                  disabled={!checked.size || busyId}
                  onClick={() => runBulk('reject')}
                  className={`rounded-full border border-rose-500/40 px-3 py-1.5 text-[11px] font-bold text-rose-800 disabled:opacity-40 ${FOCUS_RING}`}
                >
                  Reject
                </button>
              </div>
            </div>
          ) : (
            <div className="border-t border-[#757D6F]/15 bg-[#eeead7]/30 px-3 py-2.5">
              <p className="text-[11px] font-semibold text-[#3a2424]">Read-only for this role. Approve actions need the payments permission.</p>
            </div>
          )}
        </ContentCard>

        <aside className="saas-content-card flex flex-col gap-3 p-4">
          {selected ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-[#3a2424]">Receipt</p>
                  <h2 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[#2D0000]">
                    {receiptCode(selected.id)}
                  </h2>
                </div>
                <StatusPill tone={statusTone(selected.status)}>
                  {selected.status === 'pending' ? 'Pending review' : statusLabel(selected.status)}
                </StatusPill>
              </div>

              <dl className="space-y-2.5 text-xs">
                <div>
                  <dt className="font-bold uppercase tracking-wide text-[#3a2424]">User</dt>
                  <dd className="mt-0.5 font-semibold text-[#2D0000]">{selected.userEmail || selected.workspaceId}</dd>
                </div>
                <div>
                  <dt className="font-bold uppercase tracking-wide text-[#3a2424]">Plan</dt>
                  <dd className="mt-0.5 font-semibold text-[#2D0000]">
                    {PLAN_META[selected.planRequested]?.name || selected.planRequested} · {planAmount(selected.planRequested)}
                  </dd>
                </div>
                <div>
                  <dt className="font-bold uppercase tracking-wide text-[#3a2424]">Payment method</dt>
                  <dd className="mt-0.5 font-semibold text-[#2D0000]">
                    Bank transfer{selected.bankMethod ? ` · ${selected.bankMethod}` : ''}
                  </dd>
                </div>
                <div>
                  <dt className="font-bold uppercase tracking-wide text-[#3a2424]">Submitted</dt>
                  <dd className="mt-0.5 font-semibold text-[#2D0000]">{formatWhen(selected.createdAt)}</dd>
                </div>
                {selected.note ? (
                  <div>
                    <dt className="font-bold uppercase tracking-wide text-[#3a2424]">Reference / note</dt>
                    <dd className="mt-0.5 font-semibold text-[#2D0000]">{selected.note}</dd>
                  </div>
                ) : null}
                {selected.rejectReason ? (
                  <div>
                    <dt className="font-bold uppercase tracking-wide text-[#3a2424]">Reject reason</dt>
                    <dd className="mt-0.5 font-semibold text-[#6d0808]">{selected.rejectReason}</dd>
                  </div>
                ) : null}
              </dl>

              {selected.receiptUrl ? (
                <button
                  type="button"
                  onClick={() => setReceiptPreview(selected.receiptUrl)}
                  className="overflow-hidden rounded-xl border border-[#757D6F]/20 bg-white text-left"
                >
                  <img
                    src={selected.receiptUrl}
                    alt="Proof of payment"
                    className="max-h-44 w-full object-cover object-top"
                  />
                  <span className="block px-3 py-2 text-[11px] font-bold text-[#6d0808]">View full receipt</span>
                </button>
              ) : (
                <p className="rounded-xl border border-dashed border-[#757D6F]/30 px-3 py-6 text-center text-xs text-[#3a2424]">
                  No receipt image attached
                </p>
              )}

              {selected.status === 'pending' ? (
                <div className="mt-auto flex flex-col gap-2">
                  {canWrite ? (
                    <>
                      <button
                        type="button"
                        disabled={busyId === selected.id}
                        onClick={() => onActivate(selected.id)}
                        className={`btn-primary px-3 py-2.5 text-xs disabled:opacity-50 ${FOCUS_RING}`}
                      >
                        Approve &amp; Activate
                      </button>
                      <button
                        type="button"
                        disabled={busyId === selected.id}
                        onClick={() => onReject(selected.id)}
                        className={`rounded-xl border border-rose-500/40 px-3 py-2 text-xs font-bold text-rose-800 disabled:opacity-50 ${FOCUS_RING}`}
                      >
                        Reject
                      </button>
                    </>
                  ) : (
                    <p className="rounded-xl border border-[#757D6F]/20 bg-[#eeead7]/40 px-3 py-2 text-xs font-semibold text-[#3a2424]">
                      View only. Your role cannot approve or reject receipts.
                    </p>
                  )}
                  {selected.userEmail ? (
                    <a
                      href={`mailto:${encodeURIComponent(selected.userEmail)}?subject=${encodeURIComponent('Payment receipt — need more info')}`}
                      className={`rounded-xl border border-[#6d0808]/30 px-3 py-2 text-center text-xs font-bold text-[#6d0808] ${FOCUS_RING}`}
                    >
                      Email user for info
                    </a>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : (
            <EmptyState title="Select a receipt" description="Pick a row to review proof and activate." />
          )}
        </aside>
      </div>

      {receiptPreview ? <ReceiptDialog url={receiptPreview} onClose={() => setReceiptPreview(null)} /> : null}
    </>
  )
}

import { Link } from 'react-router-dom'
import ToggleSwitch from '../ToggleSwitch'
import { ContentCard, SectionTitle, StatusPill, KpiRow, KpiCard } from '../PageShell'
import { PLAN_META } from '../../lib/plans'
import { FOCUS_RING } from '../admin/adminUi'

function money(n) {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(n || 0)
  } catch {
    return `$${(Number(n) || 0).toFixed(2)}`
  }
}

function UsageBar({ label, value, max }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-[#2D0000]">{label}</span>
        <span className="tabular-nums text-[#3a2424]">
          {value} / {max} ({pct}%)
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[#eeead7]">
        <span className="block h-full rounded-full bg-[#6d0808]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function formatWhen(iso) {
  if (!iso) return '-'
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  } catch {
    return '-'
  }
}

function renewalFrom(activatedAt) {
  if (!activatedAt) return { label: '-', days: null }
  const start = new Date(activatedAt)
  if (Number.isNaN(start.getTime())) return { label: '-', days: null }
  const end = new Date(start)
  end.setDate(end.getDate() + 30)
  const days = Math.ceil((end - Date.now()) / 86400000)
  const when = end.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  return { label: days >= 0 ? `${when} (${days} days left)` : `${when} (expired)`, days }
}

export function BillingKpis({ planName, status, activatedAt, credits, connected, pending }) {
  const renewal = renewalFrom(activatedAt)
  const creditBal = credits?.balance ?? credits?.remaining
  const creditMax = credits?.monthlyAllowance ?? credits?.allowance
  return (
    <KpiRow className="design-kpi-row--5 mb-3 shrink-0">
      <KpiCard label="Current plan" value={planName} hint={status || 'inactive'} tone="accent" />
      <KpiCard label="Next renewal" value={renewal.label} hint="Bank-transfer cycle" />
      <KpiCard
        label="AI credits"
        value={
          creditBal != null && creditMax != null
            ? `${Number(creditBal).toLocaleString()} / ${Number(creditMax).toLocaleString()}`
            : creditBal != null
              ? Number(creditBal).toLocaleString()
              : '-'
        }
        hint="This cycle"
        tone="soft"
      />
      <KpiCard label="Connected accounts" value={connected != null ? String(connected) : '-'} />
      <KpiCard label="Pending receipts" value={pending ?? 0} hint={pending ? 'Awaiting review' : 'Clear'} />
    </KpiRow>
  )
}

export function BillingUsageCard({ published = 0, drafts = 0, scheduled = 0, connected = 0, credits }) {
  const used = credits?.used ?? 0
  const allowance = credits?.monthlyAllowance ?? credits?.allowance ?? 0
  return (
    <ContentCard>
      <SectionTitle title="Plan usage" description="This workspace · current cycle" />
      <div className="mt-3 space-y-3">
        {allowance > 0 ? <UsageBar label="AI credits used" value={used} max={allowance} /> : null}
        <UsageBar label="Posts published" value={published} max={200} />
        <UsageBar label="Scheduled" value={scheduled} max={100} />
        <UsageBar label="Drafts" value={drafts} max={100} />
        <UsageBar label="Connected accounts" value={connected} max={20} />
      </div>
    </ContentCard>
  )
}

export function BillingFeaturesCard({ planId, onManage }) {
  const meta = PLAN_META[planId] || PLAN_META.none
  return (
    <ContentCard>
      <SectionTitle title={`Plan features (${meta.name})`} description={meta.blurb} />
      <ul className="mt-3 space-y-1.5">
        {(meta.features || []).map((f) => (
          <li key={f} className="flex gap-2 text-xs font-semibold text-[#2D0000]">
            <span className="text-[#5a6b52]" aria-hidden>
              ✓
            </span>
            {f}
          </li>
        ))}
      </ul>
      {onManage ? (
        <button type="button" className={`btn-primary mt-4 px-3 py-2 text-xs ${FOCUS_RING}`} onClick={onManage}>
          Manage plan
        </button>
      ) : null}
    </ContentCard>
  )
}

export function BillingBankMethodCard({ banks, onGoPay }) {
  const primary = banks?.[0]
  return (
    <ContentCard>
      <SectionTitle title="Payment method" description="Bank transfer activation" />
      {primary ? (
        <>
          <p className="mt-2 text-sm font-bold text-[#2D0000]">{primary.name}</p>
          <p className="mt-0.5 text-xs text-[#3a2424]">{primary.accountTitle}</p>
          <p className="mt-2 font-mono text-sm font-semibold text-[#2D0000]">{primary.accountNumber}</p>
          <StatusPill tone="accent" className="mt-3">
            Default
          </StatusPill>
        </>
      ) : (
        <p className="mt-2 text-sm text-[#3a2424]">No bank accounts are published yet. Check back shortly or contact support.</p>
      )}
      {onGoPay ? (
        <button type="button" className={`btn-secondary mt-4 px-3 py-2 text-xs ${FOCUS_RING}`} onClick={onGoPay}>
          Upload receipt
        </button>
      ) : null}
    </ContentCard>
  )
}

export function BillingInvoicesTable({ payments, compact }) {
  const rows = compact ? (payments || []).slice(0, 5) : payments || []
  if (!rows.length) {
    return <p className="mt-3 text-sm text-[#3a2424]">No invoices yet. Submit a bank-transfer receipt to start.</p>
  }
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[32rem] text-left text-xs">
        <thead>
          <tr className="border-b border-[#2D0000]/10 text-[10px] font-bold uppercase tracking-wide text-[#3a2424]">
            <th className="px-2 py-2">Invoice</th>
            <th className="px-2 py-2">Date</th>
            <th className="px-2 py-2">Plan</th>
            <th className="px-2 py-2">Amount</th>
            <th className="px-2 py-2">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => {
            const planId = p.planRequested || p.plan
            const st = String(p.status || '').toLowerCase()
            const tone = st === 'pending' ? 'warn' : st === 'rejected' ? 'danger' : 'success'
            const label = st === 'approved' || st === 'active' ? 'Paid' : st || '-'
            return (
              <tr key={p.id || p._id} className="border-b border-[#2D0000]/6 last:border-0">
                <td className="px-2 py-2.5 font-bold tabular-nums text-[#2D0000]">
                  INV-{String(p.id || '').slice(-5).toUpperCase()}
                </td>
                <td className="px-2 py-2.5 text-[#3a2424]">{formatWhen(p.createdAt || p.submittedAt)}</td>
                <td className="px-2 py-2.5 font-semibold text-[#2D0000]">
                  {PLAN_META[planId]?.name || planId || '-'}
                </td>
                <td className="px-2 py-2.5 tabular-nums font-semibold text-[#2D0000]">
                  {money(PLAN_META[planId]?.price)}
                </td>
                <td className="px-2 py-2.5">
                  <StatusPill tone={tone}>{label}</StatusPill>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function BillingPlanCards({ currentPlan, selected, onSelect }) {
  return (
    <ContentCard>
      <SectionTitle title="Choose or change plan" description="Activate with bank transfer" />
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {['starter', 'growth', 'pro'].map((id) => {
          const t = PLAN_META[id]
          const isCurrent = currentPlan === id
          const isSelected = selected === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              className={`rounded-xl border p-4 text-left transition ${
                isSelected || isCurrent
                  ? 'border-[#6d0808]/40 bg-[#6d0808]/[0.05] ring-1 ring-[#6d0808]/25'
                  : 'border-[#757D6F]/20 bg-white hover:border-[#6d0808]/25'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-base font-bold text-[#2D0000]">{t.name}</p>
                {isCurrent ? <StatusPill tone="success">Current</StatusPill> : null}
              </div>
              <p className="mt-1 text-2xl font-extrabold text-[#2D0000]">
                {money(t.price)}
                <span className="text-sm font-medium text-[#3a2424]">/mo</span>
              </p>
              <p className="mt-2 text-xs text-[#3a2424]">{t.blurb}</p>
            </button>
          )
        })}
      </div>
    </ContentCard>
  )
}

export function BillingSettingsCard({ email }) {
  return (
    <ContentCard>
      <SectionTitle title="Billing settings" description="Workspace preferences" />
      <ul className="mt-3 space-y-3 text-xs">
        <li className="flex items-center justify-between gap-2">
          <div>
            <p className="font-bold text-[#2D0000]">Auto-renewal</p>
            <p className="text-[#3a2424]">Bank-transfer plans renew after you send the next receipt</p>
          </div>
          <ToggleSwitch checked disabled size="sm" onChange={() => {}} />
        </li>
        <li className="flex items-center justify-between gap-2">
          <div>
            <p className="font-bold text-[#2D0000]">Billing email</p>
            <p className="text-[#3a2424]">{email || '-'}</p>
          </div>
        </li>
        <li>
          <p className="font-bold text-[#2D0000]">Need to cancel?</p>
          <p className="mt-0.5 text-[#3a2424]">
            Contact support to request cancellation. Your plan stays active until it is processed.
          </p>
          <Link
            to="/contact"
            className={`mt-2 inline-block text-xs font-bold text-[#6d0808] underline-offset-2 hover:underline ${FOCUS_RING}`}
          >
            Contact support
          </Link>
        </li>
      </ul>
    </ContentCard>
  )
}

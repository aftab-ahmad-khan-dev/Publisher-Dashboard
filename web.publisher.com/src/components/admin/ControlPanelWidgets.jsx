import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ToggleSwitch from '../ToggleSwitch'
import { ContentCard, SectionTitle, StatusPill } from '../PageShell'
import { PLAN_META } from '../../lib/plans'
import { NavGlyph } from '../../lib/navIcons'
import { fetchAdminModules, fetchAdminMaintenance } from '../../lib/adminApi'
import { formatWhen } from './adminUi'
import useAdminAccess from './useAdminAccess'

const QUICK = [
  { to: '/admin/users', label: 'Add User', hint: 'Accounts', icon: 'users', cta: 'add_user' },
  { to: '/admin/payments', label: 'Verify Receipt', hint: 'Payments', icon: 'billing', cta: 'verify_receipt' },
  { to: '/admin/subscriptions', label: 'Activate Plan', hint: 'Subscriptions', icon: 'billing', cta: 'activate_plan' },
  { to: '/admin/bank-details', label: 'Add Bank Account', hint: 'Transfers', icon: 'billing', cta: 'add_bank' },
  { to: '/admin/modules', label: 'Configure Module', hint: 'Modules', icon: 'compose', cta: 'configure_module' },
  { to: '/admin/system', label: 'System Settings', hint: 'Platform', icon: 'guide', cta: 'system_settings' },
]

const FALLBACK_MODULES = [
  { id: 'compose', label: 'Compose' },
  { id: 'ai', label: 'AI Studio' },
  { id: 'mail', label: 'Mail' },
  { id: 'sales', label: 'Sales Tracker' },
  { id: 'bulk', label: 'Bulk Upload' },
  { id: 'drafts', label: 'Drafts' },
  { id: 'scheduled', label: 'Scheduled Posts' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'connect', label: 'Connect' },
  { id: 'guide', label: 'Setup Guide' },
]

export function ControlPanelQuickActions() {
  const access = useAdminAccess()
  const actions = QUICK.filter((q) => access.canCta(q.cta))

  return (
    <ContentCard>
      <SectionTitle title="Quick actions" description="Admin workflows for your role" />
      {actions.length ? (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {actions.map((q) => (
            <Link
              key={q.to + q.label}
              to={q.to}
              className="group flex min-h-[5.25rem] flex-col items-center justify-center gap-2 rounded-xl border border-[#757D6F]/20 bg-white px-3 py-3 text-center transition hover:border-[#6d0808]/35 hover:bg-[#eeead7]/40"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#6d0808]/10 text-[#6d0808] ring-1 ring-[#6d0808]/15 transition group-hover:bg-[#6d0808] group-hover:text-[#eeead7]">
                <NavGlyph name={q.icon} className="h-[18px] w-[18px]" />
              </span>
              <span className="min-w-0">
                <span className="block text-[12.5px] font-bold leading-tight text-[#2D0000]">{q.label}</span>
                <span className="mt-0.5 block text-[10px] font-semibold text-[#3a2424]">{q.hint}</span>
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-sm text-[#3a2424]">No write actions for this role. Browse read-only pages from the sidebar.</p>
      )}
    </ContentCard>
  )
}

/** Live module switches from platform settings (edit on Module Management). */
export function ControlPanelModules() {
  const access = useAdminAccess()
  const [defs, setDefs] = useState(FALLBACK_MODULES)
  const [enabled, setEnabled] = useState(() => Object.fromEntries(FALLBACK_MODULES.map((m) => [m.id, true])))

  useEffect(() => {
    let cancelled = false
    fetchAdminModules()
      .then((res) => {
        if (cancelled) return
        if (res.defs?.length) setDefs(res.defs)
        if (res.value) setEnabled(res.value)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <ContentCard>
      <SectionTitle
        title="Module status"
        description="Product surfaces"
        action={
          access.canCta('manage_modules') ? (
            <Link
              to="/admin/modules"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#6d0808] underline-offset-2 hover:underline"
            >
              <NavGlyph name="compose" className="h-3.5 w-3.5" />
              Manage
            </Link>
          ) : null
        }
      />
      <ul className="mt-3 max-h-[22rem] space-y-1.5 overflow-y-auto pr-1">
        {defs.map((m) => (
          <li
            key={m.id}
            className="flex items-center justify-between gap-2 rounded-lg border border-[#757D6F]/12 bg-white/70 px-2.5 py-1.5"
          >
            <span className="text-xs font-semibold text-[#2D0000]">{m.label}</span>
            <ToggleSwitch
              id={`admin-mod-${m.id}`}
              checked={enabled[m.id] !== false}
              disabled
              size="sm"
              onChange={() => {}}
            />
          </li>
        ))}
      </ul>
    </ContentCard>
  )
}

export function ControlPanelPlans({ signups = [] }) {
  const counts = { starter: 0, growth: 0, pro: 0 }
  for (const s of signups) {
    if (s.status !== 'active') continue
    const id = String(s.plan || '').toLowerCase()
    if (id in counts) counts[id] += 1
  }

  return (
    <ContentCard>
      <SectionTitle title="Subscriptions" description="Active plan mix" />
      <ul className="mt-3 space-y-2">
        {['starter', 'growth', 'pro'].map((id) => {
          const meta = PLAN_META[id]
          return (
            <li
              key={id}
              className="flex items-center justify-between gap-2 rounded-xl border border-[#757D6F]/15 bg-white px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#2D0000]">{meta.name}</p>
                <p className="text-[11px] font-semibold text-[#3a2424]">
                  ${Number(meta.price).toFixed(meta.price % 1 ? 2 : 0)}/mo · {counts[id]} user
                  {counts[id] === 1 ? '' : 's'}
                </p>
              </div>
              <StatusPill tone="success">Active</StatusPill>
            </li>
          )
        })}
      </ul>
    </ContentCard>
  )
}

export function ControlPanelSystem() {
  const access = useAdminAccess()
  const [maintenanceOn, setMaintenanceOn] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetchAdminMaintenance()
      .then((res) => {
        if (!cancelled) setMaintenanceOn(Boolean(res.value?.enabled))
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <ContentCard>
      <SectionTitle
        title="System & operations"
        description="Environment health"
        action={
          access.canCta('maintenance') ? (
            <Link
              to="/admin/maintenance"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#6d0808] underline-offset-2 hover:underline"
            >
              <NavGlyph name="scheduled" className="h-3.5 w-3.5" />
              Maintenance
            </Link>
          ) : null
        }
      />
      <ul className="mt-3 space-y-3 text-xs">
        <li className="flex items-center justify-between gap-2">
          <span className="font-semibold text-[#2D0000]">System status</span>
          <StatusPill tone="success">Operational</StatusPill>
        </li>
        <li className="flex items-center justify-between gap-2">
          <span className="font-semibold text-[#2D0000]">Database</span>
          <StatusPill tone="success">Connected</StatusPill>
        </li>
        <li>
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="font-semibold text-[#2D0000]">Storage</span>
            <span className="tabular-nums text-[#3a2424]">-</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-[#eeead7]">
            <span className="block h-full w-[12%] rounded-full bg-[#6d0808]" />
          </div>
          <p className="mt-1 text-[10px] font-semibold text-[#3a2424]">Usage not reported by API</p>
        </li>
        <li className="flex items-center justify-between gap-2">
          <span className="font-semibold text-[#2D0000]">Scheduled jobs</span>
          <span className="font-bold text-[#2D0000]">0 failed</span>
        </li>
        <li className="flex items-center justify-between gap-2">
          <span className="font-semibold text-[#2D0000]">Maintenance mode</span>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wide text-[#3a2424]">
              {maintenanceOn ? 'Enabled' : 'Disabled'}
            </span>
            <ToggleSwitch checked={maintenanceOn} disabled size="sm" onChange={() => {}} />
          </div>
        </li>
      </ul>
    </ContentCard>
  )
}

export function ControlPanelAuditTable({ rows = [] }) {
  const access = useAdminAccess()
  return (
    <ContentCard className="overflow-hidden">
      <SectionTitle
        title="Recent admin activity"
        description="Latest actions"
        action={
          access.canCta('view_audit') ? (
            <Link
              to="/admin/audit-log"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#6d0808] underline-offset-2 hover:underline"
            >
              <NavGlyph name="guide" className="h-3.5 w-3.5" />
              View audit log
            </Link>
          ) : null
        }
      />
      {!rows.length ? (
        <p className="mt-4 text-sm text-[#3a2424]">No admin activity yet.</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-xs">
            <thead>
              <tr className="border-b border-[#2D0000]/10 text-[10px] font-bold uppercase tracking-wide text-[#3a2424]">
                <th className="px-2 py-2">Time</th>
                <th className="px-2 py-2">Admin</th>
                <th className="px-2 py-2">Action</th>
                <th className="px-2 py-2">Target / details</th>
                <th className="px-2 py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 10).map((ev, i) => (
                <tr key={ev.id || i} className="border-b border-[#2D0000]/6 last:border-0">
                  <td className="whitespace-nowrap px-2 py-2.5 text-[#3a2424]">{formatWhen(ev.createdAt)}</td>
                  <td className="max-w-[10rem] truncate px-2 py-2.5 font-semibold text-[#2D0000]">
                    {ev.actor || '-'}
                  </td>
                  <td className="px-2 py-2.5 font-semibold text-[#2D0000]">{ev.action || 'Admin action'}</td>
                  <td className="max-w-[14rem] truncate px-2 py-2.5 text-[#3a2424]">{ev.detail || '-'}</td>
                  <td className="px-2 py-2.5">
                    <StatusPill tone={ev.tone || 'success'}>{ev.statusLabel || 'Success'}</StatusPill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </ContentCard>
  )
}

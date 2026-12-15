import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAppData } from '../../contexts/AppDataContext'
import { useAuth } from '../../contexts/AuthContext'
import { getNavGroups } from '../../lib/admin'
import { PLAN_META, effectivePlan } from '../../lib/plans'
import { NavGlyph } from '../../lib/navIcons'
import { fetchAiCredits } from '../../lib/aiApi'
import BrandLogo from '../BrandLogo'

const COLLAPSE_KEY = 'publisher.sidebar.collapsed'

function formatCredits(n) {
  if (n == null || Number.isNaN(Number(n))) return null
  return Number(n).toLocaleString()
}

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1'
  } catch {
    return false
  }
}

function SidebarLink({ item, count, collapsed }) {
  const tip = item.locked ? `${item.label} (locked)` : item.label

  return (
    <NavLink
      to={item.path}
      title={collapsed ? undefined : item.locked ? tip : item.description || tip}
      data-tooltip={tip}
      aria-label={tip}
      className={({ isActive }) =>
        `saas-nav-link ${isActive ? 'saas-nav-link--active' : ''} ${item.locked ? 'opacity-60' : ''} ${
          collapsed ? 'saas-nav-link--collapsed' : ''
        }`
      }
    >
      {({ isActive }) => (
        <>
          <span className="relative shrink-0">
            <NavGlyph name={item.icon} onDark className="h-4 w-4" />
            {collapsed && count > 0 ? (
              <span className="saas-nav-link__dot" aria-hidden>
                {count > 9 ? '9+' : count}
              </span>
            ) : null}
          </span>
          <span className="saas-nav-link__label min-w-0 flex-1 truncate">{item.label}</span>
          {!collapsed && count > 0 ? (
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                isActive ? 'bg-[#eeead7]/20 text-[#eeead7]' : 'bg-[#eeead7]/10 text-[#eeead7]/80'
              }`}
            >
              {count > 99 ? '99+' : count}
            </span>
          ) : null}
          {!collapsed && item.locked ? (
            <span className="text-[9px] font-bold uppercase tracking-wide text-[#eeead7]/45">Pro</span>
          ) : null}
        </>
      )}
    </NavLink>
  )
}

function CollapseIcon({ collapsed }) {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
      {collapsed ? (
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
      ) : (
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
      )}
    </svg>
  )
}

export default function Sidebar() {
  const { user } = useAuth()
  const { subscription, drafts, queue } = useAppData()
  const [credits, setCredits] = useState(null)
  const [collapsed, setCollapsed] = useState(readCollapsed)

  const groups = useMemo(
    () => getNavGroups(user?.email, subscription),
    [user?.email, subscription],
  )

  const planId = effectivePlan(subscription, user?.email)
  const plan = PLAN_META[planId] || PLAN_META.none
  const draftCount = drafts?.length ?? 0
  const scheduledCount = queue?.length ?? 0

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0')
    } catch {
      /* ignore */
    }
  }, [collapsed])

  useEffect(() => {
    let cancelled = false
    fetchAiCredits()
      .then((res) => {
        if (!cancelled) setCredits(res?.credits || res || null)
      })
      .catch(() => {
        if (!cancelled) setCredits(null)
      })
    return () => {
      cancelled = true
    }
  }, [subscription?.plan, subscription?.status])

  const countFor = (icon) => {
    if (icon === 'drafts') return draftCount
    if (icon === 'scheduled') return scheduledCount
    return 0
  }

  const used = credits?.used ?? 0
  const allowance = credits?.monthlyAllowance ?? 0
  const balance = credits?.balance
  const usagePct =
    allowance > 0 ? Math.min(100, Math.round((used / allowance) * 100)) : balance != null ? null : 0

  const planTip =
    balance != null
      ? `${plan.name} · ${formatCredits(balance)} credits left`
      : allowance > 0
        ? `${plan.name} · ${formatCredits(used)} / ${formatCredits(allowance)} credits`
        : `${plan.name} plan`

  return (
    <aside
      className={`saas-sidebar ${collapsed ? 'saas-sidebar--collapsed' : ''}`}
      aria-label="Workspace navigation"
      data-collapsed={collapsed ? 'true' : 'false'}
    >
      <div className="saas-sidebar__brand">
        <Link
          to="/overview"
          className="flex min-w-0 items-center gap-2.5"
          title="Overview"
          data-tooltip="Overview"
          aria-label="Publisher Suite Overview"
        >
          <BrandLogo className="h-9 w-9" />
          <div className="saas-sidebar__brand-copy min-w-0">
            <p className="truncate font-[family-name:var(--font-display)] text-[15px] font-bold tracking-tight text-[#eeead7]">
              Publisher Suite
            </p>
            <p className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-[#eeead7]">
              {plan.name}
            </p>
          </div>
        </Link>
        <button
          type="button"
          className="saas-sidebar__collapse"
          onClick={() => setCollapsed((c) => !c)}
          aria-pressed={collapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          data-tooltip={collapsed ? 'Expand' : 'Collapse'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <CollapseIcon collapsed={collapsed} />
        </button>
      </div>

      <nav className="saas-sidebar__nav" aria-label="Main">
        {groups.map((group) => (
          <div key={group.id} className="mb-1">
            <p className="saas-nav-section-label">{group.label}</p>
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => (
                <li key={item.path}>
                  <SidebarLink item={item} count={countFor(item.icon)} collapsed={collapsed} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="saas-sidebar__plan" data-tooltip={planTip}>
        <p className="saas-sidebar__plan-title">{plan.name} plan</p>
        <p className="saas-sidebar__plan-meta">
          {balance != null
            ? `${formatCredits(balance)} credits left`
            : allowance > 0
              ? `${formatCredits(used)} / ${formatCredits(allowance)} credits used`
              : plan.blurb || 'Manage your workspace plan'}
        </p>
        {usagePct != null ? (
          <div className="saas-sidebar__plan-bar" aria-hidden>
            <span style={{ width: `${usagePct}%` }} />
          </div>
        ) : null}
        <Link
          to="/billing"
          className="saas-sidebar__plan-btn"
          data-tooltip="Manage Plan"
          aria-label="Manage Plan"
          title="Manage Plan"
        >
          {collapsed ? (
            <span className="saas-sidebar__plan-btn-icon" aria-hidden>
              ★
            </span>
          ) : (
            <span className="saas-sidebar__plan-btn-label">Manage Plan</span>
          )}
        </Link>
      </div>
    </aside>
  )
}

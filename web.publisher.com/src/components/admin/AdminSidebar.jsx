import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import BrandLogo from '../BrandLogo'
import { NavGlyph } from '../../lib/navIcons'
import { ADMIN_PANEL_NAV } from '../../lib/admin'
import useAdminAccess from './useAdminAccess'

const COLLAPSE_KEY = 'publisher.adminSidebar.collapsed'

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1'
  } catch {
    return false
  }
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

function NavItem({ item, collapsed }) {
  const tip = item.description || item.label
  return (
    <NavLink
      to={item.path}
      end={item.end}
      title={collapsed ? undefined : tip}
      data-tooltip={tip}
      aria-label={tip}
      className={({ isActive }) =>
        `saas-nav-link ${isActive ? 'saas-nav-link--active' : ''} ${collapsed ? 'saas-nav-link--collapsed' : ''}`
      }
    >
      <span className="relative shrink-0">
        <NavGlyph name={item.icon} onDark className="h-4 w-4" />
      </span>
      <span className="saas-nav-link__label min-w-0 flex-1 truncate">{item.label}</span>
    </NavLink>
  )
}

/** Dedicated Platform Admin sidebar — nav filtered by session role permissions. */
export default function AdminSidebar() {
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const access = useAdminAccess()
  const nav = access.filterNav(ADMIN_PANEL_NAV)

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0')
    } catch {
      /* ignore */
    }
  }, [collapsed])

  return (
    <aside
      className={`saas-sidebar hidden lg:flex ${collapsed ? 'saas-sidebar--collapsed' : ''}`}
      aria-label="Admin Panel"
      data-collapsed={collapsed ? 'true' : 'false'}
      data-admin-role={access.roleId}
    >
      <div className="saas-sidebar__brand">
        <Link
          to="/admin/control-panel"
          className="flex min-w-0 items-center gap-2.5"
          title="Control Panel"
          data-tooltip="Control Panel"
          aria-label="Publisher Suite Admin Panel"
        >
          <BrandLogo className="h-9 w-9" />
          <div className="saas-sidebar__brand-copy min-w-0">
            <p className="truncate font-[family-name:var(--font-display)] text-[15px] font-bold tracking-tight text-[#eeead7]">
              Publisher Suite
            </p>
            <span className="mt-1 inline-flex rounded-full bg-[#eeead7]/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-[#eeead7]">
              Admin Panel
            </span>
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

      <nav className="saas-sidebar__nav scrollbar-none" aria-label="Admin">
        {nav.map((group) => (
          <div key={group.id} className="mb-1">
            {group.label ? <p className="saas-nav-section-label">{group.label}</p> : null}
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => (
                <li key={item.path + item.label}>
                  <NavItem item={item} collapsed={collapsed} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div
        className="mt-auto border-t border-[#eeead7]/10 p-3"
        data-tooltip={`${access.roleId} · Operational`}
      >
        {collapsed ? (
          <div className="flex flex-col items-center gap-1.5 py-1">
            <span className="h-2 w-2 rounded-full bg-[#5a6b52]" aria-hidden />
            <span className="sr-only">Operational</span>
          </div>
        ) : (
          <div className="rounded-xl bg-[#eeead7]/[0.06] px-3 py-2.5 ring-1 ring-[#eeead7]/10">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#eeead7]/55">Role</p>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#a8b89a]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#5a6b52]" aria-hidden />
                Operational
              </span>
            </div>
            <p className="mt-1 truncate text-[10px] font-semibold text-[#eeead7]/70">
              {access.roles.find((r) => r.id === access.roleId)?.label || 'Admin'} · v2.8.0
            </p>
          </div>
        )}
      </div>
    </aside>
  )
}

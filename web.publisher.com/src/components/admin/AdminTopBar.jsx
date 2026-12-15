import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import BrandLogo from '../BrandLogo'
import { ADMIN_PANEL_FLAT } from '../../lib/admin'
import { adminDisplayName, adminRoleLabel, logoutAdmin } from '../../lib/adminSession'
import { NavGlyph } from '../../lib/navIcons'
import { FOCUS_RING } from './adminUi'
import useAdminAccess from './useAdminAccess'
import NotificationPanel from '../NotificationPanel'

const MOBILE_TABS = [
  '/admin/control-panel',
  '/admin/users',
  '/admin/payments',
  '/admin/subscriptions',
  '/admin/audit-log',
  '/admin/system',
]

function resolvePage(pathname) {
  const exact = ADMIN_PANEL_FLAT.find((t) => t.path === pathname)
  if (exact) return exact
  const nested = ADMIN_PANEL_FLAT.find((t) => pathname.startsWith(`${t.path}/`))
  return (
    nested || {
      label: 'Control Panel',
      description: 'Platform administration, configuration and operational management.',
      icon: 'overview',
      path: '/admin/control-panel',
    }
  )
}

/** Design admin-01 header: page title | search | user menu (Sign out inside). */
export default function AdminTopBar() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const page = useMemo(() => resolvePage(pathname), [pathname])
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const access = useAdminAccess()
  const allowedFlat = useMemo(() => access.filterFlat(ADMIN_PANEL_FLAT), [access])
  const name = adminDisplayName()
  const role = adminRoleLabel()
  const initial = (name || 'A').charAt(0).toUpperCase()

  const mobileTabs = useMemo(
    () => allowedFlat.filter((t) => MOBILE_TABS.includes(t.path)),
    [allowedFlat],
  )

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return allowedFlat
      .filter((t) => `${t.label} ${t.path} ${t.description || ''}`.toLowerCase().includes(q))
      .slice(0, 7)
  }, [query, allowedFlat])

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        document.getElementById('admin-panel-search')?.focus()
      }
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!menuOpen) return undefined
    const onDoc = (e) => {
      if (!menuRef.current?.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [menuOpen])

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  const go = (path) => {
    setQuery('')
    setSearchOpen(false)
    navigate(path)
  }

  const onLogout = () => {
    setMenuOpen(false)
    logoutAdmin()
    navigate('/admin-login', { replace: true })
  }

  return (
    <header className="admin-topbar z-30 shrink-0">
      <div className="admin-topbar__inner">
        <Link
          to="/admin/control-panel"
          className="mr-2 flex shrink-0 items-center gap-2 lg:hidden"
          title="Control Panel"
        >
          <BrandLogo className="h-8 w-8" />
        </Link>

        <div className="admin-topbar__title min-w-0">
          <div className="flex min-w-0 items-center gap-3">
            <span className="admin-topbar__mark hidden sm:inline-flex" aria-hidden>
              <NavGlyph name={page.icon || 'overview'} className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="admin-topbar__eyebrow">Platform Admin</p>
              <h1 className="truncate font-[family-name:var(--font-display)] text-[1.05rem] font-bold tracking-tight text-[#2D0000] sm:text-[1.125rem]">
                {page.label}
              </h1>
              {page.description ? (
                <p className="mt-0.5 hidden max-w-xl truncate text-[11px] font-medium leading-snug text-[#3a2424] lg:block">
                  {page.description}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (results[0]) go(results[0].path)
          }}
          className="orbit-search admin-topbar__search relative min-w-0"
          role="search"
          onFocus={() => setSearchOpen(true)}
          onBlur={() => setTimeout(() => setSearchOpen(false), 150)}
        >
          <svg className="orbit-search__icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 18a7 7 0 100-14 7 7 0 000 14z" />
          </svg>
          <input
            id="admin-panel-search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setSearchOpen(true)
            }}
            placeholder=" "
            aria-label="Search users, receipts, settings"
          />
          <span className="orbit-search__copy">Search users, receipts, settings…</span>
          <kbd className="orbit-search__kbd hidden xl:inline">⌘K</kbd>
          {searchOpen && results.length > 0 ? (
            <div className="orbit-search__menu">
              {results.map((r) => (
                <button
                  key={r.path + r.label}
                  type="button"
                  className="orbit-search__item"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => go(r.path)}
                >
                  <span className="truncate font-semibold text-[#2D0000]">{r.label}</span>
                  <span className="ml-auto truncate text-[10px] font-medium text-[#3a2424]">
                    {r.description || r.path}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </form>

        <div className="admin-topbar__actions flex shrink-0 items-center gap-2">
          <NotificationPanel mode="admin" />

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              className={`admin-topbar__user flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-[#2D0000]/05 ${FOCUS_RING} ${
                menuOpen ? 'bg-[#2D0000]/05' : ''
              }`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#6d0808] text-[11px] font-bold text-[#eeead7]">
                {initial}
              </span>
              <span className="hidden min-w-0 text-left sm:block">
                <span className="block truncate text-[12px] font-bold leading-tight text-[#2D0000]">{name}</span>
                <span className="block truncate text-[10px] font-semibold leading-tight text-[#3a2424]">{role}</span>
              </span>
              <svg
                className={`hidden h-3.5 w-3.5 text-[#3a2424] sm:block ${menuOpen ? 'rotate-180' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {menuOpen ? (
              <div
                className="absolute right-0 z-50 mt-2 w-52 overflow-hidden rounded-xl border border-[#757D6F]/20 bg-white py-1 shadow-[0_12px_40px_rgba(45,0,0,0.12)]"
                role="menu"
              >
                <div className="border-b border-[#757D6F]/15 px-3 py-2.5 sm:hidden">
                  <p className="truncate text-xs font-bold text-[#2D0000]">{name}</p>
                  <p className="truncate text-[10px] font-semibold text-[#3a2424]">{role}</p>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  className={`flex w-full items-center gap-2 px-3 py-2.5 text-left text-xs font-semibold text-[#6d0808] hover:bg-[#6d0808]/06 ${FOCUS_RING}`}
                  onClick={onLogout}
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6A2.25 2.25 0 005.25 5.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l3 3m0 0l-3 3m3-3H9" />
                  </svg>
                  Sign out
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <nav className="flex gap-1 overflow-x-auto border-t border-[#757D6F]/15 px-2 py-2 lg:hidden" aria-label="Admin mobile">
        {mobileTabs.map((item) => {
          const active = pathname === item.path || pathname.startsWith(`${item.path}/`)
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold ${
                active ? 'bg-[#6d0808] text-[#eeead7]' : 'bg-white text-[#2D0000] ring-1 ring-[#757D6F]/20'
              }`}
            >
              <NavGlyph name={item.icon || 'overview'} className="h-3.5 w-3.5" />
              {item.label}
            </Link>
          )
        })}
      </nav>
    </header>
  )
}

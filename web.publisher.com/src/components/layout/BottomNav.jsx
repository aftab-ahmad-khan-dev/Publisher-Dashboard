import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { getNavItems } from '../../lib/admin'
import { useAuth } from '../../contexts/AuthContext'
import { useAppData } from '../../contexts/AppDataContext'
import { NAV_ICONS } from '../../lib/navIcons'

const ICONS = {
  overview: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v5a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 12a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1v-7z" />,
  compose: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />,
  bulk: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />,
  email: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />,
  sales: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />,
  drafts: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />,
  scheduled: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />,
  calendar: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />,
  api: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z" />,
  connect: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />,
  guide: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />,
  users: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />,
  billing: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />,
  aiStudio: <g strokeWidth={1.75}>{NAV_ICONS.aiStudio}</g>,
  usage: <g strokeWidth={1.75}>{NAV_ICONS.usage}</g>,
  marketplace: <g strokeWidth={1.75}>{NAV_ICONS.marketplace}</g>,
}

const PRIMARY = ['/overview', '/compose', '/email', '/scheduled']

function NavIcon({ icon, count, active }) {
  return (
    <span
      className={`relative flex h-9 w-9 items-center justify-center rounded-full transition ${
        active
          ? 'bg-[#6D0808] text-[#EEEAD7] keep-light'
          : 'text-[#4a3a3a] hover:bg-[#F4F3F0] hover:text-[#2D0000]'
      }`}
    >
      <svg
        className="h-[18px] w-[18px]"
        fill="none"
        viewBox="0 0 24 24"
        stroke={active ? '#EEEAD7' : 'currentColor'}
        style={active ? { color: '#EEEAD7' } : undefined}
      >
        {ICONS[icon]}
      </svg>
      {count > 0 && (icon === 'drafts' || icon === 'scheduled') && (
        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-700 px-1 text-[9px] font-bold text-white ring-2 ring-white">
          {count > 9 ? '9+' : count}
        </span>
      )}
    </span>
  )
}

export default function BottomNav() {
  const [moreOpen, setMoreOpen] = useState(false)
  const { user } = useAuth()
  const app = useAppData()
  const { pathname } = useLocation()
  const navItems = getNavItems(user?.email, app.subscription)
  const counts = { drafts: app.drafts?.length || 0, scheduled: app.queue?.length || 0 }

  const primary = PRIMARY.map((p) => navItems.find((n) => n.path === p)).filter(Boolean)
  const overflow = navItems.filter((n) => !PRIMARY.includes(n.path))
  const moreActive = overflow.some((n) => pathname.startsWith(n.path))

  return (
    <div className="lg:hidden">
      {moreOpen && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setMoreOpen(false)}
          className="fixed inset-0 z-40 bg-[#2D0000]/40 backdrop-blur-sm"
        />
      )}

      {moreOpen && (
        <div className="saas-mobile-sheet fixed inset-x-3 bottom-[4.85rem] z-50 rounded-md border border-[#757D6F]/30 bg-white p-2">
          <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#3a2424]">
            More
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {overflow.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setMoreOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                    isActive
                      ? 'bg-[#6D0808]/10 text-[#2D0000] ring-1 ring-[#6D0808]/20'
                      : 'text-[#4a3a3a] hover:bg-[#F4F3F0]'
                  }`
                }
              >
                <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  {ICONS[item.icon]}
                </svg>
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="truncate">{item.label}</span>
                  {item.locked ? (
                    <span className="rounded bg-emerald-50 px-1 text-[9px] font-bold uppercase text-emerald-700">
                      Pro
                    </span>
                  ) : null}
                </span>
              </NavLink>
            ))}
          </div>
        </div>
      )}

      <nav
        className="saas-bottom-nav fixed inset-x-0 bottom-0 z-50 flex h-[4.35rem] items-stretch justify-around border-t border-[#757D6F]/30 bg-white/98 pb-[env(safe-area-inset-bottom)] backdrop-blur"
        aria-label="Main navigation"
      >
        {primary.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={() => setMoreOpen(false)}
            className={({ isActive }) =>
              `flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition ${
                isActive ? 'text-[#2D0000]' : 'text-[#3a2424]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <NavIcon icon={item.icon} count={counts[item.icon]} active={isActive} />
                {item.label}
              </>
            )}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => setMoreOpen((o) => !o)}
          className={`flex flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition ${
            moreOpen || moreActive ? 'text-[#2D0000]' : 'text-[#3a2424]'
          }`}
        >
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-full ${
              moreOpen || moreActive ? 'bg-[#6D0808] text-[#EEEAD7]' : ''
            }`}
          >
            <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d={moreOpen ? 'M6 18 18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'}
              />
            </svg>
          </span>
          More
        </button>
      </nav>
    </div>
  )
}

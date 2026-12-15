import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { UserButton, useUser } from '@clerk/clerk-react'
import { useAppData } from '../../contexts/AppDataContext'
import { useAuth } from '../../contexts/AuthContext'
import { NAV_ITEMS } from '../../lib/constants'
import { isPlatformAdmin } from '../../lib/admin'
import { clerkAppearance } from '../../lib/clerkAppearance'
import BrandLogo from '../BrandLogo'
import NotificationPanel from '../NotificationPanel'

const USER_SEARCH_TARGETS = [
  ...NAV_ITEMS.map((n) => ({ ...n, keywords: [n.label, n.path].join(' ').toLowerCase() })),
  { path: '/email?tab=campaigns', label: 'New campaign', keywords: 'email campaign outreach send' },
  { path: '/email?tab=meetings', label: 'Meetings', keywords: 'meetings calendar book' },
  { path: '/email?tab=mailbox', label: 'Inbox', keywords: 'mail inbox mailbox messages' },
  { path: '/compose', label: 'Compose post', keywords: 'write post compose publish' },
]

const ADMIN_SEARCH_ENTRY = {
  path: '/admin-login',
  label: 'Admin Panel',
  keywords: 'admin panel control payments users bank audit login',
}

function PageLabel() {
  const { pathname } = useLocation()
  const match = NAV_ITEMS.find((n) => pathname.startsWith(n.path))
  if (!match && pathname.startsWith('/api-config')) return 'API Config'
  return match?.label ?? 'Dashboard'
}

export default function TopBar() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { user: clerkUser } = useUser()
  const { processing, processingLabel } = useAppData()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const page = PageLabel()
  const avatarUrl = clerkUser?.imageUrl || user?.imageUrl || ''
  const avatarName =
    clerkUser?.fullName ||
    clerkUser?.firstName ||
    user?.name ||
    clerkUser?.primaryEmailAddress?.emailAddress ||
    'Account'
  const avatarInitial = (avatarName || 'U').trim().charAt(0).toUpperCase() || 'U'

  const searchTargets = useMemo(() => {
    const list = [...USER_SEARCH_TARGETS]
    if (isPlatformAdmin(user?.email)) list.push(ADMIN_SEARCH_ENTRY)
    return list
  }, [user?.email])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return searchTargets
      .filter((t) => t.keywords.includes(q) || t.label.toLowerCase().includes(q))
      .slice(0, 6)
  }, [query, searchTargets])

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        document.getElementById('orbit-workspace-search')?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const go = (path) => {
    setQuery('')
    setOpen(false)
    navigate(path)
  }

  const onSubmit = (e) => {
    e.preventDefault()
    if (results[0]) go(results[0].path)
  }

  return (
    <header className="orbit-topbar z-30 shrink-0">
      <div className="orbit-topbar__inner orbit-topbar__inner--nav">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Link to="/overview" className="flex shrink-0 items-center gap-2 lg:hidden" title="Overview">
            <BrandLogo className="h-8 w-8 shrink-0" />
            <span className="hidden font-[family-name:var(--font-display)] text-[15px] font-bold tracking-tight text-[#2D0000] sm:inline">
              Publisher Suite
            </span>
          </Link>

          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold tracking-tight text-[#2D0000]">{page}</p>
            <p className="hidden truncate text-[10px] font-semibold text-[#3a2424] sm:block">
              Workspace dashboard
            </p>
          </div>
        </div>

        <div className="orbit-topbar__actions">
          <form
            onSubmit={onSubmit}
            className="orbit-search relative flex min-w-0"
            role="search"
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
          >
            <svg
              className="orbit-search__icon"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
              aria-hidden
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-4.35-4.35M11 18a7 7 0 100-14 7 7 0 000 14z"
              />
            </svg>
            <input
              id="orbit-workspace-search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setOpen(true)
              }}
              placeholder=" "
              aria-label="Search here"
            />
            <span className="orbit-search__copy">Search here</span>
            <kbd className="orbit-search__kbd hidden xl:inline">⌘K</kbd>
            {open && results.length > 0 ? (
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
                    <span className="ml-auto truncate text-[10px] font-medium text-[#3a2424]">{r.path}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </form>

          {processing ? (
            <span className="orbit-chip orbit-chip--pulse hidden xl:inline-flex" title={processingLabel}>
              <span className="orbit-live-pill__dot" />
              {processingLabel || 'Processing'}
            </span>
          ) : null}

          <div className="orbit-topbar__icons">
            <NotificationPanel />
          </div>

          <span className="orbit-topbar__divider" aria-hidden />

          <div className="orbit-topbar__account" title={avatarName}>
            {avatarUrl ? (
              <img
                key={avatarUrl}
                src={avatarUrl}
                alt=""
                className="orbit-topbar__avatar"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="orbit-topbar__avatar-fallback" aria-hidden>
                {avatarInitial}
              </span>
            )}
            <UserButton
              appearance={clerkAppearance}
              afterSignOutUrl="/sign-in"
              aria-label={avatarName}
            />
          </div>
        </div>
      </div>
    </header>
  )
}

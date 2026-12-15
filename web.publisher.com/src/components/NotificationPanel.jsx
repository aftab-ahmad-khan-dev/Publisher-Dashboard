import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { useAppDataOptional } from '../contexts/AppDataContext'
import {
  clearAdminNotifications,
  ensureServiceWorkerReady,
  loadAdminNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
  requestNotificationPermission,
  saveAdminNotifications,
} from '../lib/notifications'
import { fetchAdminPayments, fetchAdminSignups } from '../lib/backendApi'

function toneDot(tone) {
  if (tone === 'success') return 'bg-[#5a6b52]'
  if (tone === 'error') return 'bg-rose-600'
  if (tone === 'warn') return 'bg-amber-600'
  return 'bg-[#6d0808]'
}

function formatWhen(ts) {
  if (!ts) return ''
  try {
    const d = new Date(ts)
    const diff = Date.now() - d.getTime()
    if (diff < 60_000) return 'Just now'
    if (diff < 3600_000) return `${Math.floor(diff / 60_000)}m ago`
    if (diff < 86400_000) return `${Math.floor(diff / 3600_000)}h ago`
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

async function buildAdminAlerts() {
  const alerts = []
  try {
    const [payRes, signupRes] = await Promise.all([
      fetchAdminPayments('pending').catch(() => ({ payments: [] })),
      fetchAdminSignups().catch(() => ({ signups: [] })),
    ])
    const pending = (payRes.payments || []).length
    if (pending > 0) {
      alerts.push({
        id: 'admin-pending-receipts',
        title: `${pending} receipt${pending === 1 ? '' : 's'} need review`,
        body: 'Open Payments to approve or reject bank transfer proofs.',
        tone: 'warn',
        read: false,
        at: Date.now(),
        href: '/admin/payments',
      })
    }
    const active = (signupRes.signups || []).filter((s) => s.status === 'active').length
    const cancelled = (signupRes.signups || []).filter((s) => s.status === 'cancelled').length
    if (active > 0) {
      alerts.push({
        id: 'admin-active-subs',
        title: `${active} active subscription${active === 1 ? '' : 's'}`,
        body: 'Manage plans, renewals, and cancellations in Subscriptions.',
        tone: 'info',
        read: false,
        at: Date.now() - 1000,
        href: '/admin/subscriptions',
      })
    }
    if (cancelled > 0) {
      alerts.push({
        id: 'admin-cancelled-subs',
        title: `${cancelled} cancelled`,
        body: 'Cancelled workspaces no longer have plan access.',
        tone: 'error',
        read: false,
        at: Date.now() - 2000,
        href: '/admin/subscriptions',
      })
    }
  } catch {
    /* offline / unauthorized */
  }
  return alerts
}

/**
 * Shared notification panel for workspace + Admin Panel.
 * mode="admin" never requires AppDataProvider.
 */
export default function NotificationPanel({ mode = 'workspace' }) {
  const appData = useAppDataOptional()
  const isAdmin = mode === 'admin'

  const [adminList, setAdminList] = useState(() => (isAdmin ? loadAdminNotifications() : []))
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const panelRef = useRef(null)

  const workspaceList = appData?.notifications || []
  const notifications = isAdmin ? adminList : workspaceList
  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  )

  const markNotificationRead = useCallback(
    (id) => {
      if (isAdmin) {
        setAdminList((list) => markAdminNotificationRead(list, id))
        return
      }
      appData?.markNotificationRead?.(id)
    },
    [isAdmin, appData],
  )

  const markAllNotificationsRead = useCallback(() => {
    if (isAdmin) {
      setAdminList((list) => markAllAdminNotificationsRead(list))
      return
    }
    appData?.markAllNotificationsRead?.()
  }, [isAdmin, appData])

  const clearNotifications = useCallback(() => {
    if (isAdmin) {
      setAdminList(clearAdminNotifications())
      return
    }
    appData?.clearNotifications?.()
  }, [isAdmin, appData])

  useEffect(() => {
    if (!open || !isAdmin) return undefined
    let cancelled = false
    buildAdminAlerts().then((alerts) => {
      if (cancelled || !alerts.length) return
      setAdminList((prev) => {
        const ids = new Set(prev.map((n) => n.id))
        const merged = [...alerts.filter((a) => !ids.has(a.id)), ...prev]
        saveAdminNotifications(merged)
        return merged
      })
    })
    return () => {
      cancelled = true
    }
  }, [open, isAdmin])

  useEffect(() => {
    if (!open) return undefined
    const onDoc = (e) => {
      const t = e.target
      if (rootRef.current?.contains(t)) return
      if (panelRef.current?.contains(t)) return
      setOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('touchstart', onDoc, { passive: true })
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('touchstart', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const prev = document.body.style.overflow
    const mq = window.matchMedia('(max-width: 639px)')
    if (mq.matches) document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  const enablePush = async () => {
    await ensureServiceWorkerReady()
    await requestNotificationPermission()
  }

  const emptyHint = isAdmin
    ? 'Receipt reviews, subscription changes, and system alerts show up here.'
    : 'Publishes, email opens, and meeting clicks show up here.'

  const sheet = open
    ? createPortal(
        <>
          <div
            className="notif-backdrop fixed inset-0 z-[200] bg-[#2D0000]/35 sm:bg-transparent"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div
            ref={panelRef}
            role="dialog"
            aria-label={isAdmin ? 'Admin notifications' : 'Notifications'}
            className={`notif-panel z-[210] ${isAdmin ? 'notif-panel--admin' : ''}`}
          >
            <div className="notif-panel__chrome">
              <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-3.5">
                <div>
                  <p className="font-[family-name:var(--font-display)] text-sm font-bold text-[#2D0000]">
                    {isAdmin ? 'Admin alerts' : 'Notifications'}
                  </p>
                  <p className="text-[10px] font-semibold text-[#3a2424]">
                    {unreadNotificationCount
                      ? `${unreadNotificationCount} unread`
                      : 'You are up to date'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {notifications.length > 0 ? (
                    <button
                      type="button"
                      className="rounded-lg px-2 py-1 text-[10px] font-bold text-[#6d0808] hover:bg-[#6d0808]/08"
                      onClick={() => markAllNotificationsRead()}
                    >
                      Mark all read
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="rounded-lg p-1.5 text-[#3a2424] hover:bg-[#2D0000]/05 sm:hidden"
                    onClick={() => setOpen(false)}
                    aria-label="Close"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>

              {!isAdmin && 'Notification' in window && Notification.permission !== 'granted' ? (
                <button
                  type="button"
                  onClick={enablePush}
                  className="mx-3 mb-2 flex w-[calc(100%-1.5rem)] items-center justify-center gap-2 rounded-xl border border-[#6d0808]/25 bg-[#6d0808]/08 px-3 py-2 text-[11px] font-bold text-[#6d0808]"
                >
                  Enable device notifications
                </button>
              ) : null}

              <div className="notif-panel__list">
                {notifications.length === 0 ? (
                  <div className="px-4 py-10 text-center">
                    <p className="text-sm font-semibold text-[#2D0000]">No notifications yet</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#3a2424]">{emptyHint}</p>
                    {isAdmin ? (
                      <div className="mt-4 flex flex-col gap-2">
                        <Link
                          to="/admin/payments"
                          onClick={() => setOpen(false)}
                          className="text-xs font-bold text-[#6d0808] underline-offset-2 hover:underline"
                        >
                          Open Payments
                        </Link>
                        <Link
                          to="/admin/audit-log"
                          onClick={() => setOpen(false)}
                          className="text-xs font-bold text-[#6d0808] underline-offset-2 hover:underline"
                        >
                          View audit log
                        </Link>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <ul className="divide-y divide-[#2D0000]/08">
                    {notifications.map((n) => (
                      <li key={n.id}>
                        <Link
                          to={n.href || (isAdmin ? '/admin/control-panel' : '/compose')}
                          onClick={() => {
                            markNotificationRead(n.id)
                            setOpen(false)
                          }}
                          className={`flex gap-3 px-4 py-3 transition hover:bg-[#6d0808]/[0.05] ${
                            n.read ? 'opacity-70' : ''
                          }`}
                        >
                          <span
                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${toneDot(n.tone)} ${
                              n.read ? 'opacity-40' : ''
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="truncate text-[13px] font-bold text-[#2D0000]">{n.title}</p>
                              <span className="shrink-0 text-[10px] font-semibold text-[#3a2424]">
                                {formatWhen(n.at)}
                              </span>
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[#3a2424]">
                              {n.body}
                            </p>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {notifications.length > 0 ? (
                <div className="border-t border-[#2D0000]/08 px-3 py-2.5">
                  <button
                    type="button"
                    className="w-full rounded-xl py-2 text-[11px] font-bold text-[#3a2424] hover:bg-[#2D0000]/05 hover:text-[#2D0000]"
                    onClick={() => clearNotifications()}
                  >
                    Clear all
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </>,
        document.body,
      )
    : null

  return (
    <div className="relative z-[40]" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={isAdmin ? 'admin-topbar__bell notif-bell' : 'notif-bell orbit-icon-btn'}
        aria-label={isAdmin ? 'Admin notifications' : 'Notifications'}
        aria-expanded={open}
      >
        <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
        {unreadNotificationCount > 0 ? (
          <span className={isAdmin ? 'admin-topbar__bell-badge' : 'orbit-icon-btn__badge'}>
            {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
          </span>
        ) : isAdmin ? (
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#6d0808]/40" aria-hidden />
        ) : null}
      </button>
      {sheet}
    </div>
  )
}

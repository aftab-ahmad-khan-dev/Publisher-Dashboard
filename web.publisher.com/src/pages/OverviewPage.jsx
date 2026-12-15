import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppData } from '../contexts/AppDataContext'
import { isLivePublishing } from '../lib/api'
import { getOverview, sendEmailNudge } from '../lib/backendApi'
import { withTimeout } from '../lib/fetchTimeout'
import { getConnectionSummary } from '../lib/connections'
import PageShell, { PageScroll } from '../components/PageShell'
import { OverviewSkeleton } from '../components/Skeleton'
import MetricCard from '../components/dashboard/MetricCard'
import OrderStatsChart from '../components/dashboard/OrderStatsChart'
import SegmentGauge from '../components/dashboard/SegmentGauge'
import PlatformPulse from '../components/dashboard/PlatformPulse'
import PlatformPerformance from '../components/dashboard/PlatformPerformance'
import ClickDestinations from '../components/dashboard/ClickDestinations'
import BrandLogo from '../components/BrandLogo'
import PlatformIcon from '../components/PlatformIcon'

const FOLLOW_UP_PAGE_SIZE = 6
const POLL_MS = 15_000
const NUDGE_LABELS = { follow_up: 'Follow up', final_call: 'Final note', reason: 'Check in' }
const HERO_PLATFORMS = ['instagram', 'facebook', 'linkedin', 'youtube', 'threads', 'reddit', 'pinterest']

function formatCompact(n) {
  const num = Number(n) || 0
  if (num >= 1000) {
    const k = num / 1000
    return `${k >= 10 ? Math.round(k) : Math.round(k * 10) / 10}k`
  }
  return num.toLocaleString()
}

function initials(name, email) {
  const s = String(name || email || '?').trim()
  const parts = s.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return s.slice(0, 2).toUpperCase()
}

function formatAgo(ts) {
  if (!ts) return ''
  const sec = Math.max(0, Math.round((Date.now() - ts) / 1000))
  if (sec < 5) return 'just now'
  if (sec < 60) return `${sec}s ago`
  const min = Math.floor(sec / 60)
  if (min < 60) return `${min}m ago`
  return `${Math.floor(min / 60)}h ago`
}

function MailIcon() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  )
}
function OpenIcon() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    </svg>
  )
}
function ClickIcon() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
    </svg>
  )
}
function MeetIcon() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  )
}

const QUICK_ACTIONS = [
  {
    to: '/scheduled',
    label: 'Schedule',
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    to: '/bulk',
    label: 'Bulk Upload',
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
      </svg>
    ),
  },
  {
    to: '/email?tab=campaigns',
    label: 'Reports',
    icon: <MailIcon />,
  },
  {
    to: '/connect',
    label: 'Connect',
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
      </svg>
    ),
  },
]

export default function OverviewPage() {
  const { showToast, queue, drafts, published, apiConfig } = useAppData()
  const live = isLivePublishing()
  const conn = useMemo(() => getConnectionSummary(apiConfig), [apiConfig])
  const connections = useMemo(
    () => ({
      linkedin: conn.linkedInReady,
      meta: conn.metaReady,
      facebook: conn.metaReady,
      instagram: conn.metaReady,
      reddit: conn.redditReady,
      threads: conn.threadsReady,
      gmail: conn.gmailReady,
    }),
    [conn],
  )

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [followPage, setFollowPage] = useState(1)
  const [nudgeBusyId, setNudgeBusyId] = useState(null)
  const [updatedAt, setUpdatedAt] = useState(null)
  const [tick, setTick] = useState(0)

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!live) {
      setLoading(false)
      return
    }
    if (!silent) setLoading(true)
    try {
      const res = await withTimeout(getOverview(), 25_000, 'Overview took too long. Tap refresh.')
      setData(res)
      setUpdatedAt(Date.now())
      if (!silent) setFollowPage(1)
    } catch (err) {
      if (!silent) showToast(err.message || 'Failed to load overview', 'error')
    } finally {
      if (!silent) setLoading(false)
    }
  }, [live, showToast])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    if (!live) return undefined
    const id = setInterval(() => load({ silent: true }), POLL_MS)
    return () => clearInterval(id)
  }, [live, load])
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 4000)
    return () => clearInterval(id)
  }, [])

  const mail = data?.mail || {}
  const meetings = data?.meetings || {}
  const followUps = data?.followUps || []
  const series = data?.series || []
  const links = data?.links || {}
  const trends = mail.trends || {}
  const openRate = Math.round(mail.openRate ?? 0)
  const clickRate = Math.round(mail.clickRate ?? 0)
  const failed = Number(mail.failed) || 0

  const followTotalPages = Math.max(1, Math.ceil(followUps.length / FOLLOW_UP_PAGE_SIZE))
  const pagedFollowUps = useMemo(() => {
    const page = Math.min(followPage, followTotalPages)
    return followUps.slice((page - 1) * FOLLOW_UP_PAGE_SIZE, page * FOLLOW_UP_PAGE_SIZE)
  }, [followUps, followPage, followTotalPages])

  useEffect(() => {
    if (followPage > followTotalPages) setFollowPage(followTotalPages)
  }, [followPage, followTotalPages])

  const handleNudge = async (row, type) => {
    setNudgeBusyId(`${row.id}:${type}`)
    try {
      await sendEmailNudge(row.id, type)
      showToast(`${NUDGE_LABELS[type] || 'Nudge'} sent to ${row.email}`, 'success')
      setData((prev) => {
        if (!prev?.followUps) return prev
        return {
          ...prev,
          followUps: prev.followUps.map((r) =>
            r.id === row.id ? { ...r, lastNudgeType: type, lastNudgeAt: new Date().toISOString() } : r,
          ),
        }
      })
    } catch (err) {
      showToast(err.message || 'Failed to send', 'error')
    } finally {
      setNudgeBusyId(null)
    }
  }

  const downloadCsv = () => {
    if (!series.length) {
      showToast('No activity to export yet', 'info')
      return
    }
    const lines = ['date,sent,opened,clicked', ...series.map((r) => `${r.date},${r.sent},${r.opened},${r.clicked}`)]
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'mail-activity.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const ago = formatAgo(updatedAt)
  void tick

  return (
    <PageShell>
      <div className="orbit-overview-head shrink-0">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="orbit-overview-head__title">Overview</h1>
            {live && data ? (
              <span className="orbit-live-pill" title="Auto-refreshes every 15s">
                <span className="orbit-live-pill__dot" />
                Live{ago ? ` · ${ago}` : ''}
              </span>
            ) : null}
          </div>
          <p className="orbit-overview-head__sub">
            Real-time performance, meetings and warm leads across all platforms
          </p>
        </div>
        <button type="button" className="btn-secondary px-4 py-2 text-xs" onClick={() => load()}>
          Refresh
        </button>
      </div>

      <PageScroll className="pb-8">
        {!live ? (
          <div className="orbit-panel px-6 py-12 text-center">
            <p className="text-sm font-semibold text-[#2D0000]">Connect the API</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-[#3a2424]">
              Workspace stats appear once the live backend is connected.
            </p>
            <Link to="/connect" className="btn-primary mt-5 inline-flex px-4 py-2 text-xs">
              Open Connect
            </Link>
          </div>
        ) : loading && !data ? (
          <OverviewSkeleton />
        ) : (
          <div className="space-y-4">
            {/* Design row 1: Hero + Quick actions */}
            <div className="overview-grid grid-cols-1 xl:grid-cols-12">
              <div className="overview-hero overview-hero--design xl:col-span-9">
                <div className="overview-hero__copy">
                  <h2 className="overview-hero__title">Create, Publish and Grow Across All Platforms</h2>
                  <p className="overview-hero__body">
                    One workspace for campaigns, publishing, and warm-lead follow-ups.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <Link to="/email?tab=campaigns" className="btn-primary px-4 py-2.5 text-xs">
                      + New Campaign
                    </Link>
                    <Link to="/compose" className="overview-hero__ghost px-4 py-2.5 text-xs">
                      Start a Campaign
                    </Link>
                  </div>
                </div>
                <div className="overview-hero__visual" aria-hidden>
                  <div className="overview-hero__laptop">
                    <BrandLogo className="overview-hero__mark h-14 w-14" />
                  </div>
                  <div className="overview-hero__orbit">
                    {HERO_PLATFORMS.map((p) => (
                      <span key={p} className="overview-hero__chip">
                        <PlatformIcon platform={p} size="sm" />
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="overview-quick-panel xl:col-span-3">
                <div className="overview-quick-actions overview-quick-actions--grid">
                  {QUICK_ACTIONS.map((action) => (
                    <Link key={action.to} to={action.to} className="overview-quick-action">
                      <span className="overview-quick-action__icon">{action.icon}</span>
                      <span className="overview-quick-action__label">{action.label}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Design row 2: 4 KPIs only */}
            <div className="overview-grid overview-kpi-row grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                featured
                label="Mail Sent"
                value={formatCompact(mail.sent)}
                hint={`${mail.period?.sent ?? 0} in last ${mail.period?.days ?? 10} days${failed ? ` · ${failed} failed` : ''}`}
                trend={trends.sent ?? 0}
                icon={<MailIcon />}
              />
              <MetricCard
                label="Opened"
                value={formatCompact(mail.opened)}
                hint={`${openRate}% open rate`}
                trend={trends.opened ?? 0}
                icon={<OpenIcon />}
              />
              <MetricCard
                label="Clicked"
                value={formatCompact(mail.clicked)}
                hint={`${clickRate}% click rate`}
                trend={trends.clicked ?? 0}
                icon={<ClickIcon />}
              />
              <MetricCard
                label="Meetings Ahead"
                value={formatCompact(meetings.upcoming || 0)}
                hint={`${meetings.booked || 0} booked · ${followUps.length} warm`}
                trend={0}
                icon={<MeetIcon />}
              />
            </div>

            {/* Design row 3: Mail stats | Open performance | Platform pulse */}
            <div className="overview-grid overview-analytics-row grid-cols-1 xl:grid-cols-12">
              <div className="min-h-0 xl:col-span-6">
                <OrderStatsChart
                  series={series}
                  multi
                  title="Mail statistics"
                  subtitle="Sent, opened, and clicked · live series"
                  onExport={downloadCsv}
                />
              </div>
              <div className="min-h-0 xl:col-span-3">
                <SegmentGauge
                  title="Open performance"
                  description="Live open rate this period"
                  value={openRate}
                  max={100}
                  label={`of 100`}
                  sublabel={
                    Number(mail.sent)
                      ? `${formatCompact(mail.opened)} of ${formatCompact(mail.sent)}`
                      : 'Send mail to populate this gauge'
                  }
                  badge="LIVE"
                  live
                />
              </div>
              <div className="min-h-0 xl:col-span-3">
                <PlatformPulse
                  queue={queue}
                  published={published}
                  drafts={drafts}
                  mailSent={mail.sent}
                  connections={connections}
                />
              </div>
            </div>

            {/* Design row 4: Platform performance | Click destinations | Follow-up */}
            <div className="overview-grid overview-analytics-row grid-cols-1 xl:grid-cols-12">
              <div className="min-h-0 xl:col-span-5">
                <PlatformPerformance queue={queue} published={published} drafts={drafts} />
              </div>
              <div className="min-h-0 xl:col-span-4">
                <ClickDestinations links={links} />
              </div>
              <div className="min-h-0 xl:col-span-3">
                <section className="orbit-panel flex h-full flex-col">
                  <h3 className="orbit-panel__title">Follow-up needed</h3>
                  <p className="orbit-panel__desc">Engaged leads not booked yet</p>
                  <p className="mt-4 font-display text-5xl font-extrabold tabular-nums text-[#6d0808]">
                    {followUps.length}
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#3a2424]">warm leads waiting</p>
                  <div className="mt-4 flex h-12 items-end gap-1">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <span
                        key={i}
                        className="flex-1 rounded-t bg-[#6d0808]/70"
                        style={{ height: `${30 + ((i * 17) % 70)}%` }}
                      />
                    ))}
                  </div>
                  <Link to="/email?tab=campaigns" className="btn-primary mt-auto w-full px-4 py-2.5 text-center text-xs">
                    Send Outreach
                  </Link>
                </section>
              </div>
            </div>

            {/* Detail list below Design fold */}
            <section id="follow-ups" className="orbit-panel scroll-mt-4">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className="orbit-panel__title">Follow-up list</h3>
                  <p className="orbit-panel__desc">Warm leads with nudge actions</p>
                </div>
                <Link to="/email?tab=processed&engagement=engaged" className="orbit-ghost-btn">
                  View all
                </Link>
              </div>
              {followUps.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#3a2424]">No follow-ups waiting.</p>
              ) : (
                <>
                  <div className="orbit-table-wrap">
                    <table className="orbit-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Opens</th>
                          <th>Clicks</th>
                          <th className="text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pagedFollowUps.map((r) => (
                          <tr key={r.id}>
                            <td>
                              <div className="flex items-center gap-2.5">
                                <span className="orbit-avatar">{initials(r.name, r.email)}</span>
                                <span className="font-semibold text-[#2D0000]">{r.name || '—'}</span>
                              </div>
                            </td>
                            <td>
                              <a className="font-medium text-[#6D0808] hover:underline" href={`mailto:${r.email}`}>
                                {r.email}
                              </a>
                            </td>
                            <td className="tabular-nums">{r.openCount}</td>
                            <td className="tabular-nums">{r.clickCount}</td>
                            <td className="text-right">
                              <div className="flex flex-wrap justify-end gap-1.5">
                                {(['follow_up', 'final_call', 'reason']).map((type) => (
                                  <button
                                    key={type}
                                    type="button"
                                    className="orbit-ghost-btn !px-2.5 !py-1 text-[11px]"
                                    disabled={Boolean(nudgeBusyId)}
                                    onClick={() => handleNudge(r, type)}
                                  >
                                    {nudgeBusyId === `${r.id}:${type}` ? '…' : NUDGE_LABELS[type]}
                                  </button>
                                ))}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {followUps.length > FOLLOW_UP_PAGE_SIZE ? (
                    <div className="mt-4 flex justify-between gap-2 border-t border-[#757D6F]/20 pt-3">
                      <p className="text-[11px] text-[#3a2424]">
                        Page {Math.min(followPage, followTotalPages)} of {followTotalPages}
                      </p>
                      <div className="flex gap-2">
                        <button type="button" className="orbit-ghost-btn" disabled={followPage <= 1} onClick={() => setFollowPage((p) => Math.max(1, p - 1))}>
                          Previous
                        </button>
                        <button type="button" className="orbit-ghost-btn" disabled={followPage >= followTotalPages} onClick={() => setFollowPage((p) => Math.min(followTotalPages, p + 1))}>
                          Next
                        </button>
                      </div>
                    </div>
                  ) : null}
                </>
              )}
            </section>
          </div>
        )}
      </PageScroll>
    </PageShell>
  )
}

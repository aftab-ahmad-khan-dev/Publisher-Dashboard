import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import KpiCard from '../design/KpiCard'
import { getOverview } from '../../lib/backendApi'

const TIP = {
  background: '#ffffff',
  border: '1px solid rgba(45, 0, 0, 0.12)',
  borderRadius: 8,
  color: '#2D0000',
  fontSize: 12,
}

function IconSent() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
    </svg>
  )
}

function IconOpened() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
    </svg>
  )
}

function IconClicked() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.042 21.672L13.684 16.6m0 0l-2.51 2.225.569-9.47 5.227 7.917-3.286-.672zM12 2.25V4.5m5.834.166l-1.591 1.591M20.25 10.5H18M7.757 14.743l-1.59 1.59M6 10.5H3.75m4.007-4.243l-1.59-1.59" />
    </svg>
  )
}

function IconMeetings() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
    </svg>
  )
}

function daysFallback(messages = []) {
  const days = 10
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const rows = []
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
    rows.push({
      key,
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      sent: 0,
      opened: 0,
      clicked: 0,
    })
  }
  const index = Object.fromEntries(rows.map((row, i) => [row.key, i]))
  for (const message of messages) {
    const raw = message.sentAt || message.createdAt
    if (!raw) continue
    const d = new Date(raw)
    if (Number.isNaN(d.getTime())) continue
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
    const at = index[key]
    if (at == null) continue
    rows[at].sent += 1
    if ((message.openCount || 0) > 0 || message.status === 'opened' || message.status === 'clicked') {
      rows[at].opened += 1
    }
    if ((message.clickCount || 0) > 0 || message.status === 'clicked') rows[at].clicked += 1
  }
  return rows
}

/**
 * KPI band shown above the mailbox panes.
 * Numbers come from /email/overview, with mailbox counts as a fallback.
 */
export default function MailInboxReportBand({
  sent = 0,
  opened = 0,
  clicked = 0,
  meetings = 0,
  messages = [],
}) {
  const [overview, setOverview] = useState(null)

  useEffect(() => {
    let cancelled = false
    getOverview()
      .then((res) => {
        if (!cancelled) setOverview(res)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const mail = overview?.mail
  const series = useMemo(() => {
    const live = Array.isArray(overview?.series) ? overview.series : []
    if (live.some((row) => (row.sent || 0) + (row.opened || 0) + (row.clicked || 0) > 0)) {
      return live
    }
    return daysFallback(messages)
  }, [overview, messages])

  const empty = !series.length || series.every((row) => !(row.sent || row.opened || row.clicked))
  const sentValue = mail?.sent ?? sent
  const openedValue = mail?.opened ?? opened
  const clickedValue = mail?.clicked ?? clicked
  const meetingsValue = overview?.meetings?.booked ?? meetings
  const trends = mail?.trends || {}

  return (
    <section className="mail-report-band" aria-label="Email performance">
      <div className="mail-report-kpis">
        <KpiCard
          label="Sent"
          value={Number(sentValue || 0).toLocaleString()}
          trend={mail ? trends.sent : undefined}
          hint={mail ? 'vs previous period' : 'In the mailbox'}
          icon={<IconSent />}
          tone="accent"
        />
        <KpiCard
          label="Opened"
          value={Number(openedValue || 0).toLocaleString()}
          trend={mail ? trends.opened : undefined}
          hint={mail?.openRate != null ? `${mail.openRate}% open rate` : 'Opened messages'}
          icon={<IconOpened />}
        />
        <KpiCard
          label="Clicked"
          value={Number(clickedValue || 0).toLocaleString()}
          trend={mail ? trends.clicked : undefined}
          hint={mail?.clickRate != null ? `${mail.clickRate}% click rate` : 'Tracked clicks'}
          icon={<IconClicked />}
          tone="soft"
        />
        <KpiCard
          label="Meetings"
          value={Number(meetingsValue || 0).toLocaleString()}
          hint={overview?.meetings?.upcoming ? `${overview.meetings.upcoming} upcoming` : 'Booked from campaigns'}
          icon={<IconMeetings />}
        />
      </div>

      <div className="mail-report-chart">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#2D0000]">Email Performance</h3>
          <div className="flex items-center gap-3 text-[10px] font-semibold text-[#4a3530]">
            <span className="inline-flex items-center gap-1">
              <i className="mail-legend mail-legend--sent" /> Sent
            </span>
            <span className="inline-flex items-center gap-1">
              <i className="mail-legend mail-legend--opened" /> Opened
            </span>
            <span className="inline-flex items-center gap-1">
              <i className="mail-legend mail-legend--clicked" /> Clicked
            </span>
          </div>
        </div>
        <div className="h-[108px]">
          {empty ? (
            <p className="flex h-full items-center justify-center text-center text-xs text-[#4a3530]">
              Performance bars appear after campaigns send.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series} barGap={1} barCategoryGap="22%">
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#4a3530', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis hide />
                <Tooltip
                  cursor={{ fill: 'rgba(109, 8, 8, 0.06)' }}
                  contentStyle={TIP}
                />
                <Bar dataKey="sent" fill="#6d0808" radius={[3, 3, 0, 0]} />
                <Bar dataKey="opened" fill="#a86a64" radius={[3, 3, 0, 0]} />
                <Bar dataKey="clicked" fill="#5a6b52" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </section>
  )
}

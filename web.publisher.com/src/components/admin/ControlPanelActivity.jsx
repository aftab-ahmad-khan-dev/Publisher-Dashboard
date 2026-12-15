import { useMemo, useState } from 'react'
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ContentCard, SectionTitle } from '../PageShell'

function Tip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-[#757D6F]/25 bg-[#eeead7] px-3 py-2 shadow-sm">
      <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#3a2424]">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="text-[11px] font-semibold text-[#2D0000]">
          {p.name}: {Number(p.value || 0).toLocaleString()}
        </p>
      ))}
    </div>
  )
}

/** Build a 30-day series from user/signup timestamps (zeros when empty). */
export function buildActivitySeries(users = [], signups = []) {
  const days = 30
  const now = new Date()
  const buckets = []
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(now)
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() - i)
    buckets.push({
      key: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      users: 0,
      subscriptions: 0,
    })
  }
  const index = Object.fromEntries(buckets.map((b, i) => [b.key, i]))

  for (const u of users) {
    const iso = String(u.createdAt || u.created_at || '').slice(0, 10)
    if (iso in index) buckets[index[iso]].users += 1
  }
  for (const s of signups) {
    const iso = String(s.activatedAt || s.createdAt || s.updatedAt || '').slice(0, 10)
    if (iso in index && (s.status === 'active' || s.plan)) buckets[index[iso]].subscriptions += 1
  }

  // Cumulative so a sparse feed still reads as a trend.
  let u = 0
  let sub = 0
  return buckets.map((b) => {
    u += b.users
    sub += b.subscriptions
    return { ...b, users: u, subscriptions: sub }
  })
}

export default function ControlPanelActivity({ series }) {
  const [range, setRange] = useState(30)
  const data = useMemo(() => (series || []).slice(-range), [series, range])
  const empty = !data.length || data.every((d) => !d.users && !d.subscriptions)

  return (
    <ContentCard className="flex min-h-[18rem] flex-col">
      <SectionTitle
        title="Platform activity"
        description="Users and subscriptions · cumulative"
        action={
          <select
            className="rounded-lg border border-[#757D6F]/30 bg-white px-2 py-1 text-[11px] font-semibold text-[#2D0000]"
            value={range}
            onChange={(e) => setRange(Number(e.target.value))}
            aria-label="Activity range"
          >
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
          </select>
        }
      />
      <div className="mt-3 min-h-[14rem] flex-1">
        {empty ? (
          <p className="flex h-full min-h-[14rem] items-center justify-center text-sm text-[#3a2424]">
            No activity in this range yet.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height="100%" minHeight={220}>
            <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="rgba(45,0,0,0.08)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#3a2424', fontSize: 10, fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fill: '#3a2424', fontSize: 10, fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
                width={28}
                allowDecimals={false}
              />
              <Tooltip content={<Tip />} />
              <Legend wrapperStyle={{ fontSize: 11, fontWeight: 700 }} />
              <Area
                type="monotone"
                dataKey="subscriptions"
                name="Subscriptions"
                stroke="#a86a64"
                fill="rgba(109,8,8,0.12)"
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="users"
                name="Users"
                stroke="#6d0808"
                strokeWidth={2.5}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </ContentCard>
  )
}

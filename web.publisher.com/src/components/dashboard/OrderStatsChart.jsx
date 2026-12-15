import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="orbit-chart-tip">
      <p className="orbit-chart-tip__label mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="text-[11px] font-semibold text-[#2D0000]">
          {p.name}: {Number(p.value || 0).toLocaleString()}
        </p>
      ))}
    </div>
  )
}

/**
 * Design Mail Statistics: Sent + Opened bars, Clicked line (or single-key fallback).
 */
export default function OrderStatsChart({
  series = [],
  title = 'Mail statistics',
  subtitle = 'Sent, opened, and clicked · last days',
  dataKey = 'sent',
  multi = false,
  onExport,
}) {
  const [range, setRange] = useState(10)
  const data = useMemo(() => {
    const rows = Array.isArray(series) ? series : []
    return rows.slice(-range).map((r) => ({
      label: r.label || r.date,
      sent: Number(r.sent || 0),
      opened: Number(r.opened || 0),
      clicked: Number(r.clicked || 0),
      value: Number(r[dataKey] || 0),
    }))
  }, [series, range, dataKey])

  const empty = !data.length || data.every((d) => (multi ? !(d.sent || d.opened || d.clicked) : !d.value))

  return (
    <section className="orbit-panel flex h-full min-h-[20rem] flex-col">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="orbit-panel__title">{title}</h3>
          <p className="orbit-panel__desc">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            className="orbit-select"
            value={range}
            onChange={(e) => setRange(Number(e.target.value))}
            aria-label="Chart range"
          >
            <option value={7}>Last 7 days</option>
            <option value={10}>Last 10 days</option>
          </select>
          {onExport && !empty ? (
            <button type="button" className="orbit-ghost-btn" onClick={onExport}>
              Export
            </button>
          ) : null}
        </div>
      </div>

      <div className="min-h-0 flex-1">
        {empty ? (
          <div className="flex h-[240px] items-center justify-center rounded-2xl border border-dashed border-[#757D6F]/45 bg-[#EEEAD7]">
            <p className="max-w-xs text-center text-sm font-medium text-[#3a2424]">
              Activity appears here after campaigns start sending.
            </p>
          </div>
        ) : multi ? (
          <ResponsiveContainer width="100%" height={240}>
            <ComposedChart data={data} margin={{ top: 12, right: 8, left: -8, bottom: 0 }} barCategoryGap="28%">
              <CartesianGrid stroke="rgba(45,0,0,0.08)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#3a2424', fontSize: 11, fontWeight: 600 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#3a2424', fontSize: 11, fontWeight: 600 }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip cursor={{ fill: 'rgba(109,8,8,0.06)' }} content={<ChartTip />} />
              <Legend wrapperStyle={{ fontSize: 11, color: '#2d0000', fontWeight: 650 }} />
              <Bar dataKey="sent" name="Sent" fill="#c4a4a0" radius={[6, 6, 0, 0]} maxBarSize={22} />
              <Bar dataKey="opened" name="Opened" fill="#6d0808" radius={[6, 6, 0, 0]} maxBarSize={22} />
              <Line
                type="monotone"
                dataKey="clicked"
                name="Clicked"
                stroke="#5a6b52"
                strokeWidth={2}
                dot={{ r: 3, fill: '#5a6b52' }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={data} margin={{ top: 28, right: 8, left: -8, bottom: 0 }} barCategoryGap="28%">
              <CartesianGrid stroke="rgba(45,0,0,0.08)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#3a2424', fontSize: 11, fontWeight: 600 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#3a2424', fontSize: 11, fontWeight: 600 }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip cursor={{ fill: 'rgba(109,8,8,0.06)' }} content={<ChartTip />} />
              <Bar dataKey="value" fill="#6D0808" radius={[10, 10, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  )
}

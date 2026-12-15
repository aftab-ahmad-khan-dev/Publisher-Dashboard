import { CARD, HEADING, formatDate, formatNumber } from '../ai/aiUi'
import { channelLabel } from '../../lib/aiApi'

const ACTION_LABELS = {
  postPack: 'Post ideas',
  post_pack: 'Post ideas',
  ideas: 'Post ideas',
  image: 'AI images',
  templateVideo: 'Template videos',
  template_video: 'Template videos',
  aiVideo: 'AI videos',
  ai_video: 'AI videos',
  trendScan: 'Trend scans',
  trend_scan: 'Trend scans',
  topup: 'Top-up added',
  refund: 'Credits returned',
}

export function actionLabel(action) {
  if (!action) return 'Other'
  if (ACTION_LABELS[action]) return ACTION_LABELS[action]
  const words = String(action).replace(/[_-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** Credits per action as horizontal bars; each row also states its numbers in text. */
export function ActionBreakdown({ rows = [] }) {
  const sorted = [...rows].sort((a, b) => (b.credits || 0) - (a.credits || 0))
  const max = Math.max(1, ...sorted.map((r) => r.credits || 0))
  return (
    <section className={`${CARD} p-4 sm:p-5`} aria-labelledby="usage-breakdown-title">
      <h2 id="usage-breakdown-title" className={`${HEADING} text-lg`}>Credits by action</h2>
      {sorted.length === 0 ? (
        <p className="mt-3 text-sm text-[#3a2424]">No AI actions in this period yet.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {sorted.map((r) => {
            const width = Math.max(2, ((r.credits || 0) / max) * 100)
            return (
              <li key={r.action} title={`${actionLabel(r.action)}: ${formatNumber(r.credits)} credits over ${formatNumber(r.count)} uses`}>
                <div className="flex items-baseline justify-between gap-2 text-[13px]">
                  <span className="font-semibold text-[#2D0000]">{actionLabel(r.action)}</span>
                  <span className="tabular-nums text-[#3a2424]">
                    <strong className="text-[#2D0000]">{formatNumber(r.credits)}</strong> credits · {formatNumber(r.count)} {r.count === 1 ? 'use' : 'uses'}
                  </span>
                </div>
                <div className="mt-1 h-2 w-full rounded-[4px] bg-[#eeead7]" aria-hidden>
                  <div className="h-full rounded-[4px] bg-[#6d0808]" style={{ width: `${width}%` }} />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export function Counter({ label, value, hint }) {
  return (
    <div className={`${CARD} px-4 py-3`}>
      <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#3a2424]">{label}</p>
      <p className="mt-0.5 font-[family-name:var(--font-display)] text-2xl font-extrabold tabular-nums tracking-tight text-[#2D0000]">
        {formatNumber(value)}
      </p>
      {hint ? <p className="text-[11.5px] text-[#3a2424]">{hint}</p> : null}
    </div>
  )
}

const STATUS_TEXT = {
  settled: 'Done',
  done: 'Done',
  ok: 'Done',
  reserved: 'In progress',
  pending: 'In progress',
  refunded: 'Returned',
  failed: 'Failed, returned',
}

/** Recent credit activity as a real table (it doubles as the data view for the charts above). */
export function RecentActivity({ rows = [] }) {
  return (
    <section className={`${CARD} p-4 sm:p-5`} aria-labelledby="usage-recent-title">
      <h2 id="usage-recent-title" className={`${HEADING} text-lg`}>Recent activity</h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-[#3a2424]">Nothing yet. Activity shows here once you use the AI studio.</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-[13px]">
            <caption className="sr-only">Recent AI credit activity, newest first</caption>
            <thead>
              <tr className="border-b border-[#757D6F]/20 text-[10.5px] uppercase tracking-wider text-[#3a2424]">
                <th scope="col" className="py-2 pr-3 font-bold">When</th>
                <th scope="col" className="py-2 pr-3 font-bold">Action</th>
                <th scope="col" className="py-2 pr-3 font-bold">Channel</th>
                <th scope="col" className="py-2 pr-3 text-right font-bold">Credits</th>
                <th scope="col" className="py-2 font-bold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#757D6F]/10">
              {rows.map((r, i) => (
                <tr key={`${r.at}-${i}`}>
                  <td className="whitespace-nowrap py-2 pr-3 text-[#3a2424]">{formatDate(r.at, true)}</td>
                  <td className="py-2 pr-3 font-semibold text-[#2D0000]">{actionLabel(r.action)}</td>
                  <td className="py-2 pr-3 text-[#2e2a28]">{r.channel ? channelLabel(r.channel) : 'All'}</td>
                  <td className="py-2 pr-3 text-right tabular-nums text-[#2D0000]">{formatNumber(r.credits)}</td>
                  <td className="py-2 text-[#2e2a28]">{STATUS_TEXT[r.status] || r.status || ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

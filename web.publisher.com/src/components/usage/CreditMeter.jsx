import { CARD, HEADING, formatDate, formatNumber } from '../ai/aiUi'

/**
 * Monthly credit meter: used of allowance, an 80% alert line with a marker,
 * and a plain-text summary so the numbers never rely on the bar alone.
 */
export default function CreditMeter({ used = 0, allowance = 0, reserved = 0, topupBalance = 0, balance, periodStart, periodEnd }) {
  const pct = allowance > 0 ? Math.min(100, Math.round((used / allowance) * 100)) : 0
  const reservedPct = allowance > 0 ? Math.min(100 - pct, (reserved / allowance) * 100) : 0
  const fill = pct >= 100 ? 'bg-[#6d0808]' : pct >= 80 ? 'bg-[#b45309]' : 'bg-[#6d0808]'
  const summary = allowance > 0
    ? `${formatNumber(used)} of ${formatNumber(allowance)} monthly credits used, ${pct} percent. Alert at 80 percent.`
    : 'Your plan has no monthly AI credits.'

  return (
    <section className={`${CARD} p-4 sm:p-5`} aria-labelledby="usage-meter-title">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="usage-meter-title" className={`${HEADING} text-lg`}>AI credits this month</h2>
          {periodStart || periodEnd ? (
            <p className="text-[12.5px] text-[#3a2424]">
              {formatDate(periodStart)} to {formatDate(periodEnd)}. Monthly credits reset and do not roll over.
            </p>
          ) : null}
        </div>
        <p className="text-right">
          <span className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight text-[#2D0000]">
            {formatNumber(used)}
          </span>
          <span className="text-sm font-semibold text-[#3a2424]"> of {formatNumber(allowance)}</span>
        </p>
      </div>

      <div className="relative mt-4 pt-5">
        <div
          role="meter"
          aria-label="Monthly AI credits used"
          aria-valuemin={0}
          aria-valuemax={allowance || 0}
          aria-valuenow={Math.min(used, allowance || used)}
          aria-valuetext={summary}
          className="flex h-3 w-full overflow-hidden rounded-[4px] bg-[#eeead7]"
        >
          <div className={`h-full ${fill} transition-[width] duration-500`} style={{ width: `${pct}%` }} />
          {reservedPct > 0 ? (
            <div
              className="h-full bg-[#6d0808]/35"
              style={{ width: `${reservedPct}%` }}
              title={`${formatNumber(reserved)} credits held for jobs in progress`}
            />
          ) : null}
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-[80%] flex flex-col items-center" aria-hidden>
          <span className="-translate-x-1/2 whitespace-nowrap text-[10px] font-bold uppercase tracking-wider text-[#b45309]">80% alert</span>
          <span className="mt-0.5 h-5 w-0.5 -translate-x-1/2 rounded-full bg-[#b45309]" />
        </div>
      </div>

      <p className="sr-only">{summary}</p>

      <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ['Left to use', balance ?? Math.max(0, allowance - used) + topupBalance],
          ['Monthly allowance', allowance],
          ['Held for running jobs', reserved],
          ['Top-up credits', topupBalance],
        ].map(([label, value]) => (
          <div key={label} className="rounded-[4px] border border-[#757D6F]/15 bg-[#F7F7F7] px-3 py-2">
            <dt className="text-[10.5px] font-bold uppercase tracking-wider text-[#3a2424]">{label}</dt>
            <dd className="mt-0.5 text-lg font-bold tabular-nums text-[#2D0000]">{formatNumber(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

import { PLATFORM_META } from '../../lib/constants'
import PlatformIcon from '../PlatformIcon'
import { ContentCard, KpiRow, KpiCard, SectionTitle } from '../PageShell'

export default function ScheduledInsights({ queued, upcoming, published, failed, bars, trend }) {
  const max = Math.max(1, ...trend.map((day) => day.count))
  const { rows, total } = bars

  return (
    <div className="scheduled-insights">
      <KpiRow>
        <KpiCard label="Scheduled" value={queued} tone="accent" hint="In the queue" />
        <KpiCard label="Upcoming" value={upcoming} />
        <KpiCard label="Published" value={published} tone="soft" />
        <KpiCard label="Failed" value={failed} />
      </KpiRow>

      <ContentCard>
        <SectionTitle title="By platform" description={total ? `${total} placements` : 'No posts yet'} />
        {rows.length === 0 ? (
          <p className="text-xs text-[#3a2424]">Queued posts will break down by platform here.</p>
        ) : (
          <ul className="space-y-2.5">
            {rows.map(([key, count]) => {
              const meta = PLATFORM_META[key]
              const pct = total ? Math.round((count / total) * 100) : 0
              return (
                <li key={key}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-[11px]">
                    <span className="flex min-w-0 items-center gap-1.5 font-semibold text-[#2D0000]">
                      <PlatformIcon platform={key} size="2xs" />
                      <span className="truncate">{meta?.label || key}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-[#3a2424]">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#eeead7]">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, background: meta?.solid || '#6d0808' }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </ContentCard>

      <ContentCard>
        <SectionTitle title="Publishing trend" description="Next 7 days" />
        <div className="mt-2 flex h-28 items-end gap-1">
          {trend.map((day) => {
            const height = day.count ? Math.max(12, Math.round((day.count / max) * 100)) : 8
            return (
              <div key={day.key} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                <div className="flex h-20 w-full items-end justify-center">
                  <div
                    className="w-full max-w-[1.35rem] rounded-sm"
                    style={{ height: `${height}%`, background: day.count ? '#6d0808' : '#eeead7' }}
                    title={`${day.count} post${day.count === 1 ? '' : 's'}`}
                  />
                </div>
                <span className="text-center text-[9px] font-semibold leading-tight text-[#3a2424]">
                  {day.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </span>
              </div>
            )
          })}
        </div>
      </ContentCard>
    </div>
  )
}

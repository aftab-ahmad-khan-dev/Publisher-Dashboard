import PlatformIcon from '../PlatformIcon'
import { ContentCard, SectionTitle } from '../PageShell'
import { BANDS, bandFor, dayKey, postTitle } from './scheduledModel'

export default function WeekCalendar({
  days,
  items,
  selectedId,
  onSelect,
  weekLabel,
  onPrev,
  onNext,
  onToday,
}) {
  const today = new Date().toDateString()

  return (
    <ContentCard className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionTitle title="Week" description="Days are columns. Posts sit in morning, afternoon, or evening." />
        <div className="flex flex-wrap items-center gap-1">
          <button type="button" className="btn-secondary px-2 py-1 text-xs" onClick={onPrev} aria-label="Previous week">
            Prev
          </button>
          <span className="px-2 text-xs font-bold text-[#2D0000]">{weekLabel}</span>
          <button type="button" className="btn-secondary px-2 py-1 text-xs" onClick={onNext} aria-label="Next week">
            Next
          </button>
          <button type="button" className="btn-secondary px-2 py-1 text-xs" onClick={onToday}>
            Today
          </button>
        </div>
      </div>

      <div className="mt-3 overflow-x-auto">
        <div className="week-cal">
          <div className="week-cal__time" />
          {days.map((day) => {
            const key = day.toDateString()
            const count = items.filter((item) => dayKey(item._when) === key).length
            const isToday = key === today
            return (
              <div key={key} className={`week-cal__head ${isToday ? 'week-cal__head--today' : ''}`}>
                <p className="text-[10px] font-bold uppercase text-[#3a2424]">
                  {day.toLocaleDateString(undefined, { weekday: 'short' })}
                </p>
                <p className={`text-sm font-bold tabular-nums ${isToday ? 'text-[#6d0808]' : 'text-[#2D0000]'}`}>
                  {day.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </p>
                <p className="text-[10px] font-semibold text-[#3a2424]">
                  {count} post{count === 1 ? '' : 's'}
                </p>
              </div>
            )
          })}

          {BANDS.map((band) => (
            <div key={band.id} className="week-cal__band">
              <div className="week-cal__time">
                <p>{band.label}</p>
                <p className="mt-0.5 font-medium">{band.hint}</p>
              </div>
              {days.map((day) => {
                const key = day.toDateString()
                const cellItems = items.filter(
                  (item) => dayKey(item._when) === key && bandFor(item._when) === band.id,
                )
                const shown = cellItems.slice(0, 3)
                const extra = cellItems.length - shown.length
                const isToday = key === today
                return (
                  <div
                    key={`${band.id}-${key}`}
                    className={`week-cal__cell ${isToday ? 'week-cal__cell--today' : ''}`}
                  >
                    {shown.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        title={postTitle(item)}
                        onClick={() => onSelect(item.id)}
                        className={`week-cal__chip ${selectedId === item.id ? 'week-cal__chip--on' : ''}`}
                      >
                        <PlatformIcon platform={item.platforms?.[0]} size="2xs" />
                        <span>{postTitle(item)}</span>
                      </button>
                    ))}
                    {extra > 0 ? (
                      <p className="mt-1 text-[10px] font-semibold text-[#6d0808]">+{extra} more</p>
                    ) : null}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </ContentCard>
  )
}

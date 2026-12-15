import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppData } from '../contexts/AppDataContext'
import { PlatformIconGroup } from '../components/PlatformIcon'
import PageHeader from '../components/PageHeader'
import PageShell, { PageBody, KpiRow, KpiCard, ContentCard } from '../components/PageShell'
import PostPreviewModal from '../components/PostPreviewModal'
import { formatScheduledISO } from '../lib/scheduleUtils'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

function dateKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function CalendarPage() {
  const { queue, published } = useAppData()
  const [cursor, setCursor] = useState(() => new Date())
  const [previewing, setPreviewing] = useState(null)

  const year = cursor.getFullYear()
  const month = cursor.getMonth()

  const postsByDay = useMemo(() => {
    const map = {}
    queue.forEach((item) => {
      const d = new Date(item.scheduledAt)
      const key = dateKey(d)
      if (!map[key]) map[key] = []
      map[key].push(item)
    })
    return map
  }, [queue])

  const days = useMemo(() => {
    const first = new Date(year, month, 1)
    const startPad = first.getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const cells = []
    for (let i = 0; i < startPad; i++) cells.push(null)
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d))
    return cells
  }, [year, month])

  const selectedKey = dateKey(cursor)
  const selectedPosts = postsByDay[selectedKey] || []
  const daysWithPosts = Object.keys(postsByDay).filter((k) =>
    k.startsWith(`${year}-${String(month + 1).padStart(2, '0')}`),
  ).length
  const publishedCount = published?.length || 0
  const totalPosts = queue.length + publishedCount

  const upcoming = useMemo(() => {
    const now = Date.now()
    return [...queue]
      .filter((p) => new Date(p.scheduledAt).getTime() >= now)
      .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))
      .slice(0, 5)
  }, [queue])

  const prevMonth = () => setCursor(new Date(year, month - 1, 1))
  const nextMonth = () => setCursor(new Date(year, month + 1, 1))

  return (
    <PageShell>
      <PageHeader
        title="Calendar"
        subtitle="Plan, schedule and manage your content with a visual calendar"
        action={
          <Link to="/compose" className="btn-primary px-3 py-1.5 text-xs">
            Create post
          </Link>
        }
      />

      <KpiRow className="mb-4 shrink-0">
        <KpiCard label="Total posts" value={totalPosts} tone="accent" />
        <KpiCard label="Scheduled" value={queue.length} hint={`${daysWithPosts} days this month`} />
        <KpiCard label="Published" value={publishedCount} tone="soft" />
        <KpiCard label="Selected day" value={selectedPosts.length} hint="Posts on this date" />
      </KpiRow>

      <PageBody className="saas-calendar-shell min-h-0 flex-1 overflow-y-auto lg:overflow-hidden">
        <ContentCard className="flex min-h-[320px] flex-col lg:min-h-0 lg:overflow-hidden">
          <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-[#2D0000]">
              {MONTHS[month]} <span className="text-[#3a2424]">{year}</span>
            </h3>
            <div className="flex gap-1">
              <button type="button" onClick={prevMonth} className="btn-icon" aria-label="Previous month">
                ‹
              </button>
              <button
                type="button"
                onClick={() => setCursor(new Date())}
                className="btn-secondary px-2.5 py-1 text-[10px]"
              >
                Today
              </button>
              <button type="button" onClick={nextMonth} className="btn-icon" aria-label="Next month">
                ›
              </button>
            </div>
          </div>

          <div className="mb-2 grid shrink-0 grid-cols-7 gap-1 text-center text-[8px] font-bold uppercase tracking-wider text-[#3a2424] sm:text-[9px]">
            {WEEKDAYS.map((d) => (
              <div key={d} className="truncate px-0.5">
                <span className="sm:hidden">{d.slice(0, 1)}</span>
                <span className="hidden sm:inline">{d}</span>
              </div>
            ))}
          </div>

          <div className="saas-calendar-grid">
            {days.map((day, idx) => {
              if (!day) return <div key={`empty-${idx}`} />
              const key = dateKey(day)
              const posts = postsByDay[key] || []
              const isToday = dateKey(new Date()) === key
              const isSelected = dateKey(cursor) === key
              const platforms = [...new Set(posts.flatMap((p) => p.platforms))]

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCursor(day)}
                  className={`saas-calendar-day ${
                    isSelected ? 'saas-calendar-day--selected' : posts.length ? 'calendar-day-has-post' : ''
                  } ${isToday ? 'saas-calendar-day--today' : ''}`}
                >
                  <span className={`text-xs font-bold ${isToday ? 'text-[#6d0808]' : 'text-[#2D0000]'}`}>
                    {day.getDate()}
                  </span>
                  {platforms.length > 0 ? (
                    <div className="saas-calendar-day__platforms mt-auto min-w-0 overflow-hidden pt-0.5">
                      <PlatformIconGroup platforms={platforms} size="2xs" maxVisible={2} className="lg:hidden" />
                      <PlatformIconGroup platforms={platforms} size="xs" maxVisible={4} className="hidden lg:flex" />
                    </div>
                  ) : null}
                </button>
              )
            })}
          </div>
        </ContentCard>

        <div className="flex min-h-0 flex-col gap-3">
          <ContentCard className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <h3 className="shrink-0 text-base font-bold text-[#2D0000]">
              {cursor.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
            </h3>
            <p className="shrink-0 text-[11px] font-medium text-[#3a2424]">
              {selectedPosts.length} post(s) scheduled
            </p>
            <ul className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto">
              {selectedPosts.length === 0 ? (
                <li className="rounded-[var(--radius-md)] border border-dashed border-[#757D6F]/30 px-4 py-10 text-center">
                  <p className="text-sm font-semibold text-[#2D0000]">No posts this day</p>
                  <p className="mt-1 text-xs font-medium text-[#3a2424]">Schedule from Compose or open the queue.</p>
                </li>
              ) : (
                selectedPosts.map((item) => (
                  <li key={item.id}>
                    <button type="button" onClick={() => setPreviewing(item)} className="saas-list-item w-full text-left">
                      <PlatformIconGroup platforms={item.platforms} size="xs" maxVisible={5} />
                      <p className="mt-1.5 line-clamp-2 text-xs font-medium text-[#2D0000]">{item.body}</p>
                      <p className="mt-1 text-[10px] font-semibold text-[#3a2424]">
                        {formatScheduledISO(item.scheduledAt, item.timezone)}
                      </p>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </ContentCard>

          <ContentCard>
            <h3 className="text-sm font-bold text-[#2D0000]">Upcoming</h3>
            <ul className="mt-2 space-y-2">
              {upcoming.length === 0 ? (
                <li className="text-xs font-medium text-[#3a2424]">Nothing scheduled ahead</li>
              ) : (
                upcoming.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className="w-full rounded-[var(--radius-sm)] px-2 py-1.5 text-left hover:bg-[#2D0000]/04"
                      onClick={() => setPreviewing(item)}
                    >
                      <p className="line-clamp-1 text-xs font-semibold text-[#2D0000]">{item.body || 'Scheduled post'}</p>
                      <p className="mt-0.5 text-[10px] font-medium text-[#3a2424]">
                        {formatScheduledISO(item.scheduledAt, item.timezone)}
                      </p>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </ContentCard>
        </div>
      </PageBody>

      <PostPreviewModal open={!!previewing} item={previewing} onClose={() => setPreviewing(null)} />
    </PageShell>
  )
}

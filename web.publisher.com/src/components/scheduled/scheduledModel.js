export const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'published', label: 'Published' },
  { id: 'failed', label: 'Failed' },
]

export const BANDS = [
  { id: 'morning', label: 'Morning', hint: '6:00 AM', start: 6, end: 12 },
  { id: 'afternoon', label: 'Afternoon', hint: '12:00 PM', start: 12, end: 17 },
  { id: 'evening', label: 'Evening', hint: '5:00 PM', start: 17, end: 24 },
]

export function queueBucket(item) {
  const status = String(item?.status || '').toLowerCase()
  if (status === 'failed' || status === 'error') return 'failed'
  if (status === 'published' || status === 'sent') return 'published'
  return 'upcoming'
}

export function mergeScheduleItems(queue = [], published = []) {
  const queued = queue.map((item) => ({
    ...item,
    _bucket: queueBucket(item),
    _when: item.scheduledAt,
    _source: 'queue',
  }))
  const done = published.map((item) => ({
    ...item,
    _bucket: 'published',
    _when: item.publishedAt || item.scheduledAt,
    scheduledAt: item.scheduledAt || item.publishedAt,
    status: item.status || 'published',
    _source: 'published',
  }))
  return [...queued, ...done]
}

export function startOfWeek(d = new Date()) {
  const x = new Date(d)
  x.setDate(x.getDate() - x.getDay())
  x.setHours(0, 0, 0, 0)
  return x
}

export function weekDaysFrom(offset = 0) {
  const base = startOfWeek()
  base.setDate(base.getDate() + offset * 7)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(base)
    d.setDate(base.getDate() + i)
    return d
  })
}

export function formatWeekRange(days) {
  if (!days?.length) return ''
  const left = days[0].toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  const right = days[days.length - 1].toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
  return `${left} - ${right}`
}

export function dayKey(iso) {
  if (!iso) return ''
  const t = new Date(iso)
  if (Number.isNaN(t.getTime())) return ''
  return new Date(t.getFullYear(), t.getMonth(), t.getDate()).toDateString()
}

export function bandFor(iso) {
  const t = new Date(iso)
  if (Number.isNaN(t.getTime())) return 'morning'
  const hour = t.getHours()
  if (hour < 12) return 'morning'
  if (hour < 17) return 'afternoon'
  return 'evening'
}

export function postTitle(item) {
  if (item?.bulkTitle) return item.bulkTitle
  if (item?.poll?.enabled && item.poll.question) return item.poll.question
  const line = String(item?.body || '').trim().split('\n').find(Boolean) || ''
  return line.slice(0, 90) || 'Scheduled post'
}

export function statusMeta(item) {
  const bucket = item?._bucket || queueBucket(item)
  if (bucket === 'failed') return { label: 'Failed', tone: 'danger' }
  if (bucket === 'published') return { label: 'Published', tone: 'success' }
  if (String(item?.status || '').toLowerCase() === 'publishing') return { label: 'Publishing', tone: 'warn' }
  return { label: 'Upcoming', tone: 'accent' }
}

export function platformBars(items) {
  const counts = new Map()
  for (const item of items) {
    for (const key of item.platforms || []) {
      counts.set(key, (counts.get(key) || 0) + 1)
    }
  }
  const rows = [...counts.entries()].sort((a, b) => b[1] - a[1])
  const total = rows.reduce((sum, [, count]) => sum + count, 0)
  return { total, rows }
}

export function trendDays(items, days = 7) {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(start)
    date.setDate(start.getDate() + i)
    const key = date.toDateString()
    const count = items.filter((item) => dayKey(item._when || item.scheduledAt) === key).length
    return { date, key, count }
  })
}

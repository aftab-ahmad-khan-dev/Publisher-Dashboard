import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppData } from '../contexts/AppDataContext'
import { rescheduleMissedRemote } from '../lib/backendApi'
import { showToast } from '../lib/toast'
import PageHeader from '../components/PageHeader'
import PageShell, { PageBody, PageScroll } from '../components/PageShell'
import EditScheduledModal from '../components/EditScheduledModal'
import ConfirmDialog from '../components/ConfirmDialog'
import PostPreviewModal from '../components/PostPreviewModal'
import ScheduledInsights from '../components/scheduled/ScheduledInsights'
import WeekCalendar from '../components/scheduled/WeekCalendar'
import ScheduledTable from '../components/scheduled/ScheduledTable'
import ScheduledPreview from '../components/scheduled/ScheduledPreview'
import {
  FILTERS,
  formatWeekRange,
  mergeScheduleItems,
  platformBars,
  trendDays,
  weekDaysFrom,
} from '../components/scheduled/scheduledModel'

export default function ScheduledPage() {
  const {
    queue,
    published,
    cancelScheduled,
    cancelAllScheduled,
    editScheduled,
    refreshFromServer,
    runWithLoading,
    processing,
  } = useAppData()
  const [filter, setFilter] = useState('all')
  const [weekOffset, setWeekOffset] = useState(0)
  const [previewing, setPreviewing] = useState(null)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [deletingAll, setDeletingAll] = useState(false)
  const [selectedId, setSelectedId] = useState(null)

  const items = useMemo(() => mergeScheduleItems(queue, published), [queue, published])
  const counts = useMemo(
    () => ({
      all: items.length,
      upcoming: items.filter((item) => item._bucket === 'upcoming').length,
      published: items.filter((item) => item._bucket === 'published').length,
      failed: items.filter((item) => item._bucket === 'failed').length,
    }),
    [items],
  )
  const filtered = useMemo(() => {
    const list = filter === 'all' ? items : items.filter((item) => item._bucket === filter)
    return [...list].sort((a, b) => new Date(a._when || 0) - new Date(b._when || 0))
  }, [items, filter])

  const days = useMemo(() => weekDaysFrom(weekOffset), [weekOffset])
  const queueItems = useMemo(() => items.filter((item) => item._source === 'queue'), [items])
  const bars = useMemo(() => platformBars(queueItems), [queueItems])
  const trend = useMemo(() => trendDays(queueItems), [queueItems])

  const selectedItem = useMemo(() => {
    if (selectedId) return items.find((item) => item.id === selectedId) ?? null
    return filtered[0] ?? null
  }, [items, filtered, selectedId])

  useEffect(() => {
    if (selectedId && !filtered.some((item) => item.id === selectedId)) {
      setSelectedId(filtered[0]?.id ?? null)
    }
  }, [filtered, selectedId])

  const missingImages = queue.filter((item) => item.imageMissing).length

  const handleRescheduleMissed = () =>
    runWithLoading('Rescheduling missed posts…', async () => {
      try {
        const result = await rescheduleMissedRemote({ fromToday: true })
        await refreshFromServer?.()
        showToast(`Rescheduled ${result.rescheduled} post(s) from today onward`, 'success')
      } catch (err) {
        showToast(err.message || 'Could not reschedule posts', 'error')
      }
    })

  return (
    <PageShell>
      <PageHeader
        title="Scheduled Posts"
        subtitle="Filter by status, scan the week, and open a post in the preview."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => refreshFromServer?.()}
              disabled={processing}
              className="btn-secondary px-3 py-1.5 text-xs disabled:opacity-50"
            >
              {processing ? 'Refreshing…' : 'Refresh'}
            </button>
            {queue.length > 0 ? (
              <button
                type="button"
                onClick={handleRescheduleMissed}
                disabled={processing}
                className="btn-secondary px-3 py-1.5 text-xs disabled:opacity-50"
              >
                Reschedule from today
              </button>
            ) : null}
            {queue.length > 0 ? (
              <button type="button" onClick={() => setDeletingAll(true)} className="btn-danger px-3 py-1.5 text-xs">
                Delete all
              </button>
            ) : null}
            <Link to="/compose" className="btn-primary px-3 py-1.5 text-xs">
              + New Post
            </Link>
          </div>
        }
      />

      <div className="mb-3 flex shrink-0">
        <div className="saas-tabs">
          {FILTERS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`saas-tab ${filter === tab.id ? 'saas-tab--active' : ''}`}
            >
              {tab.label}
              <span className="ml-1.5 rounded-full bg-[#eeead7] px-1.5 py-0.5 text-[10px] font-bold text-[#6d0808]">
                {counts[tab.id]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {missingImages > 0 ? (
        <div className="mb-3 shrink-0 rounded-md border border-amber-700/30 bg-[#eeead7] px-4 py-3 text-sm text-[#2D0000]">
          <strong className="font-semibold">{missingImages} post(s)</strong> are missing images. Re-upload via{' '}
          <Link to="/bulk" className="font-semibold text-[#6d0808] underline underline-offset-2">
            Bulk Upload
          </Link>{' '}
          to restore them, then use Reschedule from today.
        </div>
      ) : null}

      <PageBody className="scheduled-design-grid">
        <PageScroll className="space-y-3">
          <ScheduledInsights
            queued={queue.length}
            upcoming={counts.upcoming}
            published={counts.published}
            failed={counts.failed}
            bars={bars}
            trend={trend}
          />
          <WeekCalendar
            days={days}
            items={filtered}
            selectedId={selectedItem?.id}
            onSelect={setSelectedId}
            weekLabel={formatWeekRange(days)}
            onPrev={() => setWeekOffset((n) => n - 1)}
            onNext={() => setWeekOffset((n) => n + 1)}
            onToday={() => setWeekOffset(0)}
          />
          <ScheduledTable
            items={filtered}
            selectedId={selectedItem?.id}
            onSelect={setSelectedId}
            onPreview={setPreviewing}
            onEdit={setEditing}
            onDelete={setDeleting}
          />
        </PageScroll>
        <ScheduledPreview item={selectedItem} onEdit={setEditing} onDelete={setDeleting} />
      </PageBody>

      <PostPreviewModal open={!!previewing} item={previewing} onClose={() => setPreviewing(null)} />

      <EditScheduledModal
        open={!!editing}
        item={editing}
        onClose={() => setEditing(null)}
        onSave={(updates) => editScheduled(editing.id, updates)}
      />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => cancelScheduled(deleting.id)}
        title="Delete scheduled post?"
        message="This post will be removed from your queue and won't be published. This can't be undone."
        confirmLabel="Delete post"
        destructive
      />

      <ConfirmDialog
        open={deletingAll}
        onClose={() => setDeletingAll(false)}
        onConfirm={() => cancelAllScheduled()}
        title="Delete all scheduled posts?"
        message={`This will remove all ${queue.length} posts from your queue. They won't be published. This can't be undone.`}
        confirmLabel="Delete all"
        destructive
      />
    </PageShell>
  )
}

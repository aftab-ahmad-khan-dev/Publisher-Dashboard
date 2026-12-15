import { ContentCard, SectionTitle, StatusPill } from '../PageShell'

function QueueRow({ title, meta, status }) {
  const percent = status.percent
  return (
    <li className="rounded-lg border border-[#2D0000]/8 bg-white px-3 py-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-[#2D0000]">{title}</p>
          <p className="truncate text-[10px] text-[#3a2424]">{meta}</p>
        </div>
        <StatusPill tone={status.tone} className="shrink-0">
          {percent != null ? `${Math.round(percent)}%` : status.label}
        </StatusPill>
      </div>
      {percent != null ? (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#eeead7]">
          <div
            className="h-full rounded-full bg-[#6d0808]"
            style={{ width: `${Math.max(0, Math.min(100, percent))}%` }}
          />
        </div>
      ) : null}
    </li>
  )
}

export default function BulkQueuePanel({
  items,
  onClear,
  startDate,
  onStartDate,
  timezone,
  scheduling,
  canSchedule,
  scheduleLabel,
  onSchedule,
  live,
  guide,
}) {
  return (
    <ContentCard className="flex h-full flex-col">
      <SectionTitle
        title="Upload queue"
        description={`${items.length} item${items.length === 1 ? '' : 's'}`}
        action={
          <button
            type="button"
            onClick={onClear}
            disabled={items.length === 0 || scheduling}
            className="text-[11px] font-semibold text-[#6d0808] hover:underline disabled:opacity-40"
          >
            Clear all
          </button>
        }
      />
      {items.length === 0 ? (
        <p className="py-8 text-center text-xs text-[#3a2424]">
          Parsed posts and images appear here before you schedule.
        </p>
      ) : (
        <ul className="mt-1 max-h-80 space-y-2 overflow-y-auto scrollbar-none">
          {items.map((item) => (
            <QueueRow key={item.id} title={item.title} meta={item.meta} status={item.status} />
          ))}
        </ul>
      )}

      <div className="mt-4 border-t border-[#2D0000]/8 pt-3">
        <SectionTitle title="Schedule" description={`Each post publishes at 12:00 PM (${timezone})`} />
        <label className="field-label mt-2">Day 1 starts on</label>
        <input
          type="date"
          value={startDate}
          onChange={(e) => onStartDate(e.target.value)}
          className="input-premium"
        />
        {guide ? <div className="mt-3">{guide}</div> : null}
        <button
          type="button"
          disabled={!canSchedule}
          onClick={onSchedule}
          className="btn-primary mt-3 w-full py-2.5 text-sm disabled:opacity-50"
        >
          {scheduling ? 'Scheduling…' : scheduleLabel}
        </button>
        {!live ? (
          <p className="mt-2 text-center text-[11px] text-amber-800">
            Set VITE_API_BASE_URL for MongoDB-backed scheduling.
          </p>
        ) : null}
      </div>
    </ContentCard>
  )
}

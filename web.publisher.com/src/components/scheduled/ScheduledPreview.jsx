import { PlatformIconGroup } from '../PlatformIcon'
import { SectionTitle, StatusPill } from '../PageShell'
import { formatScheduledISO } from '../../lib/scheduleUtils'
import { useScheduledImageUrl, ScheduledImagePlaceholder } from '../../lib/scheduledImage'
import { postTitle, statusMeta } from './scheduledModel'

export default function ScheduledPreview({ item, onEdit, onDelete }) {
  const queueItem = item && item._source !== 'published' ? item : null
  const { url: thumbUrl, missing: imageMissing } = useScheduledImageUrl(queueItem)

  if (!item) {
    return (
      <aside className="scheduled-preview-panel">
        <SectionTitle title="Post preview" description="Select a post on the calendar or in the table." />
      </aside>
    )
  }

  const body = item.poll?.enabled ? item.poll.question || item.body : item.body
  const status = statusMeta(item)
  const editable = item._source !== 'published'

  return (
    <aside className="scheduled-preview-panel scrollbar-none">
      <SectionTitle title="Post preview" description={postTitle(item)} />
      {(thumbUrl || imageMissing) && (
        <div className="mt-3 overflow-hidden rounded-lg border border-[#2D0000]/10 bg-white">
          {thumbUrl ? (
            <img src={thumbUrl} alt="" className="max-h-44 w-full object-cover" />
          ) : (
            <ScheduledImagePlaceholder className="py-6" />
          )}
        </div>
      )}
      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#2D0000]">
        {body || 'Scheduled post'}
      </p>
      <div className="mt-4 space-y-2 text-xs text-[#3a2424]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-[#2D0000]">Platforms</span>
          <PlatformIconGroup platforms={item.platforms} size="sm" />
        </div>
        <div>
          <span className="font-semibold text-[#2D0000]">Scheduled for</span>
          <p className="mt-0.5 font-medium text-[#2D0000]">
            {item.scheduledAt ? formatScheduledISO(item.scheduledAt, item.timezone) : 'Time not set'}
          </p>
        </div>
        <div>
          <span className="font-semibold text-[#2D0000]">Timezone</span>
          <p className="mt-0.5">{item.timezone || 'Local'}</p>
        </div>
        <StatusPill tone={status.tone}>{status.label}</StatusPill>
        {item.error ? <p className="text-[11px] text-[#6d0808]">{item.error}</p> : null}
      </div>
      {editable ? (
        <div className="mt-5 grid grid-cols-1 gap-2">
          <button type="button" onClick={() => onEdit(item)} className="btn-primary py-2 text-xs">
            Edit
          </button>
          <button type="button" onClick={() => onEdit(item)} className="btn-secondary py-2 text-xs">
            Reschedule
          </button>
          <button type="button" onClick={() => onDelete(item)} className="btn-danger py-2 text-xs">
            Cancel
          </button>
        </div>
      ) : null}
    </aside>
  )
}

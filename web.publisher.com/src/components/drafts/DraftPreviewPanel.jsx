import { PlatformIconGroup } from '../PlatformIcon'
import { formatDraftDate } from '../../lib/draftUtils'

export default function DraftPreviewPanel({ draft, onEdit, onDelete, onClose }) {
  if (!draft) {
    return (
      <aside className="saas-content-card flex h-full min-h-[18rem] flex-col items-center justify-center p-6 text-center">
        <p className="text-sm font-semibold text-[#2D0000]">Draft preview</p>
        <p className="mt-1 max-w-[14rem] text-xs font-medium text-[#3a2424]">
          Select a draft from the list to preview caption, platforms, and actions.
        </p>
      </aside>
    )
  }

  const platforms = Object.entries(draft.platforms || {})
    .filter(([, on]) => on)
    .map(([p]) => p)
  const chars = String(draft.body || '').length
  const imageName = Array.isArray(draft.imageMeta)
    ? draft.imageMeta[0]?.name
    : draft.imageMeta?.name

  return (
    <aside className="saas-content-card flex h-full min-h-0 flex-col overflow-hidden p-0">
      <div className="flex items-center justify-between border-b border-[#757D6F]/20 px-4 py-3">
        <h3 className="text-sm font-bold text-[#2D0000]">Draft preview</h3>
        {onClose ? (
          <button type="button" className="btn-icon text-xs" onClick={onClose} aria-label="Close preview">
            ×
          </button>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <div className="flex aspect-[4/3] items-center justify-center rounded-[var(--radius-md)] bg-[#f7f7f7] text-center">
          {imageName ? (
            <p className="px-4 text-xs font-semibold text-[#3a2424]">{imageName}</p>
          ) : (
            <p className="text-xs font-medium text-[#3a2424]">No media attached</p>
          )}
        </div>

        <div>
          <p className="text-sm font-bold text-[#2D0000]">{draft.title || 'Untitled draft'}</p>
          <p className="mt-1 text-[11px] font-semibold tabular-nums text-[#3a2424]">
            {chars.toLocaleString()} / 2,200 characters
          </p>
          <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-[#3a2424]">
            {draft.body || 'Empty draft'}
          </p>
        </div>

        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-[#3a2424]">Platforms</p>
          <div className="mt-1.5">
            <PlatformIconGroup platforms={platforms} size="sm" />
          </div>
        </div>

        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-[#3a2424]">Last modified</p>
          <p className="mt-1 text-xs font-semibold text-[#2D0000]">{formatDraftDate(draft.updatedAt)}</p>
        </div>
      </div>

      <div className="space-y-2 border-t border-[#757D6F]/20 p-4">
        <button type="button" className="btn-primary w-full py-2.5 text-xs" onClick={() => onEdit?.(draft.id)}>
          Edit draft
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className="btn-secondary py-2 text-xs"
            onClick={() => onEdit?.(draft.id)}
          >
            Schedule
          </button>
          <button type="button" className="btn-danger py-2 text-xs" onClick={() => onDelete?.(draft.id)}>
            Delete
          </button>
        </div>
      </div>
    </aside>
  )
}

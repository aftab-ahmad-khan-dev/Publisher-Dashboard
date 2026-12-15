import PlatformIcon from '../PlatformIcon'
import { IdeaStatus } from './IdeaCard'
import { CARD, HEADING, FOCUS_RING, formatDate } from './aiUi'
import { channelLabel } from '../../lib/aiApi'

/** Design-style generated content table for AI Studio Create tab. */
export default function GeneratedTable({ ideas = [], onOpen, emptyHint }) {
  return (
    <section className={`${CARD} overflow-hidden`} aria-labelledby="ai-generated-title">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#757D6F]/20 px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <h2 id="ai-generated-title" className={`${HEADING} text-base`}>
            Generated content
          </h2>
          <p className="mt-0.5 text-[12px] font-semibold text-[#2D0000]">
            Your generated ideas appear here. Review, edit, approve or schedule them.
          </p>
        </div>
      </div>

      {ideas.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm font-semibold text-[#2D0000] sm:px-5">
          {emptyHint || 'Generate ideas above to fill this table.'}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="orbit-table w-full min-w-[40rem]">
            <thead>
              <tr>
                <th>Topic / Content</th>
                <th>Channels</th>
                <th>Created</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {ideas.map((idea) => {
                const channels = Object.keys(idea.copy || {})
                const preview = Object.values(idea.copy || {})[0] || ''
                return (
                  <tr key={idea.id}>
                    <td className="max-w-[18rem]">
                      <p className="truncate font-semibold text-[#2D0000]">{idea.angle || 'Untitled idea'}</p>
                      {preview ? (
                        <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-[#2D0000]/80">
                          {String(preview)}
                        </p>
                      ) : null}
                    </td>
                    <td>
                      <div className="flex items-center gap-1" title={channels.map(channelLabel).join(', ')}>
                        {channels.slice(0, 4).map((c) =>
                          ['instagram', 'facebook', 'linkedin', 'x', 'threads', 'reddit', 'pinterest', 'quora'].includes(c) ? (
                            <PlatformIcon key={c} platform={c} size="xs" />
                          ) : (
                            <span
                              key={c}
                              className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#6d0808] text-[8px] font-bold text-[#eeead7]"
                            >
                              {channelLabel(c).slice(0, 1)}
                            </span>
                          ),
                        )}
                        {channels.length > 4 ? (
                          <span className="text-[10px] font-bold text-[#2D0000]">+{channels.length - 4}</span>
                        ) : null}
                      </div>
                    </td>
                    <td className="whitespace-nowrap text-[12px] font-semibold text-[#2D0000]">
                      {idea.createdAt ? formatDate(idea.createdAt) : 'Just now'}
                    </td>
                    <td>
                      <IdeaStatus status={idea.status || 'draft'} />
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => onOpen?.(idea)}
                        className={`rounded-full px-2.5 py-1 text-[12px] font-semibold text-[#6d0808] hover:bg-[#6d0808]/10 ${FOCUS_RING}`}
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

import { PlatformIconGroup } from '../PlatformIcon'
import { ContentCard, SectionTitle, StatusPill } from '../PageShell'
import { formatScheduledISO } from '../../lib/scheduleUtils'
import { postTitle, statusMeta } from './scheduledModel'

export default function ScheduledTable({ items, selectedId, onSelect, onPreview, onEdit, onDelete }) {
  return (
    <ContentCard className="overflow-hidden">
      <SectionTitle title="Scheduled posts" description={`${items.length} in this view`} />
      {items.length === 0 ? (
        <p className="py-8 text-center text-xs text-[#3a2424]">Nothing matches this status.</p>
      ) : (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-xs">
            <thead>
              <tr className="border-b border-[#2D0000]/10 text-[10px] font-bold uppercase tracking-wide text-[#3a2424]">
                <th className="px-2 py-2 font-bold">Title</th>
                <th className="px-2 py-2 font-bold">Platforms</th>
                <th className="px-2 py-2 font-bold">Time</th>
                <th className="px-2 py-2 font-bold">Status</th>
                <th className="px-2 py-2 font-bold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const status = statusMeta(item)
                const editable = item._source !== 'published'
                const selected = selectedId === item.id
                return (
                  <tr
                    key={`${item._source}-${item.id}`}
                    onClick={() => onSelect(item.id)}
                    className={`cursor-pointer border-b border-[#2D0000]/6 last:border-0 ${
                      selected ? 'bg-[#eeead7]' : 'hover:bg-[#eeead7]/50'
                    }`}
                  >
                    <td className="max-w-[16rem] truncate px-2 py-2.5 font-semibold text-[#2D0000]">
                      {postTitle(item)}
                    </td>
                    <td className="px-2 py-2.5">
                      <PlatformIconGroup platforms={item.platforms} size="xs" maxVisible={4} />
                    </td>
                    <td className="whitespace-nowrap px-2 py-2.5 text-[#3a2424]">
                      {item.scheduledAt ? formatScheduledISO(item.scheduledAt, item.timezone) : '-'}
                    </td>
                    <td className="px-2 py-2.5">
                      <StatusPill tone={status.tone}>{status.label}</StatusPill>
                    </td>
                    <td className="px-2 py-2.5">
                      <div className="flex flex-wrap gap-2">
                        {editable ? (
                          <button
                            type="button"
                            className="text-[11px] font-semibold text-[#6d0808] hover:underline"
                            onClick={(event) => {
                              event.stopPropagation()
                              onPreview(item)
                            }}
                          >
                            Preview
                          </button>
                        ) : null}
                        {editable ? (
                          <button
                            type="button"
                            className="text-[11px] font-semibold text-[#6d0808] hover:underline"
                            onClick={(event) => {
                              event.stopPropagation()
                              onEdit(item)
                            }}
                          >
                            Edit
                          </button>
                        ) : null}
                        {editable ? (
                          <button
                            type="button"
                            className="text-[11px] font-semibold text-[#6d0808] hover:underline"
                            onClick={(event) => {
                              event.stopPropagation()
                              onDelete(item)
                            }}
                          >
                            Delete
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </ContentCard>
  )
}

import { Link } from 'react-router-dom'
import { PlatformIconGroup } from '../PlatformIcon'
import { ContentCard, EmptyState, SectionTitle, StatusPill } from '../PageShell'
import { formatScheduledISO } from '../../lib/scheduleUtils'

function titleOf(item) {
  if (item.bulkTitle) return item.bulkTitle
  const line = String(item.body || '').trim().split('\n').find(Boolean) || ''
  return line.slice(0, 80) || 'Scheduled post'
}

export function BulkSavedQueue({ items, completed }) {
  return (
    <ContentCard>
      <SectionTitle
        title="Queue"
        description={
          completed
            ? `Scheduled ${completed} post${completed === 1 ? '' : 's'}. They publish from the queue.`
            : 'Posts waiting to publish'
        }
        action={
          <Link to="/scheduled" className="text-[11px] font-semibold text-[#6d0808] hover:underline">
            Open scheduled
          </Link>
        }
      />
      {items.length === 0 ? (
        <EmptyState
          title="Queue is empty"
          description="Paste content and schedule a batch. Posts land here after they are saved."
        />
      ) : (
        <ul className="mt-2 divide-y divide-[#2D0000]/8">
          {items.slice(0, 30).map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#2D0000]">{titleOf(item)}</p>
                <p className="text-[10px] text-[#3a2424]">
                  {item.scheduledAt ? formatScheduledISO(item.scheduledAt, item.timezone) : 'Time not set'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <PlatformIconGroup platforms={item.platforms} size="xs" maxVisible={4} />
                <StatusPill tone={item.status === 'failed' ? 'danger' : 'accent'}>
                  {item.status === 'failed' ? 'Failed' : item.status === 'publishing' ? 'Publishing' : 'Queued'}
                </StatusPill>
              </div>
            </li>
          ))}
        </ul>
      )}
    </ContentCard>
  )
}

export function BulkHistory({ items }) {
  if (!items?.length) {
    return (
      <EmptyState
        title="No upload history yet"
        description="Published posts from this workspace show up here after they go out."
      />
    )
  }

  return (
    <ContentCard className="overflow-hidden">
      <SectionTitle title="History" description={`${items.length} published`} />
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[36rem] text-left text-xs">
          <thead>
            <tr className="border-b border-[#2D0000]/10 text-[10px] font-bold uppercase tracking-wide text-[#3a2424]">
              <th className="px-2 py-2 font-bold">Post</th>
              <th className="px-2 py-2 font-bold">Platforms</th>
              <th className="px-2 py-2 font-bold">Published</th>
              <th className="px-2 py-2 font-bold">Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b border-[#2D0000]/6 last:border-0">
                <td className="max-w-[18rem] truncate px-2 py-2.5 font-semibold text-[#2D0000]">
                  {titleOf(item)}
                </td>
                <td className="px-2 py-2.5">
                  <PlatformIconGroup platforms={item.platforms} size="xs" maxVisible={4} />
                </td>
                <td className="px-2 py-2.5 text-[#3a2424]">
                  {item.publishedAt
                    ? new Date(item.publishedAt).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })
                    : '-'}
                </td>
                <td className="px-2 py-2.5">
                  <StatusPill tone="success">{item.status || 'Published'}</StatusPill>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ContentCard>
  )
}

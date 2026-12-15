import { useCallback, useEffect, useState } from 'react'
import { Skeleton } from '../Skeleton'
import { AiDraftBadge, AiErrorState, CARD, HEADING, FOCUS_RING, formatDate } from './aiUi'
import IdeaCard, { IdeaStatus } from './IdeaCard'
import { listIdeas, channelLabel } from '../../lib/aiApi'

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'draft', label: 'To review' },
  { value: 'approved', label: 'Approved' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'rejected', label: 'Rejected' },
]

function HistoryRow({ idea, onChanged, onError }) {
  const [expanded, setExpanded] = useState(false)
  const channels = Object.keys(idea.copy || {})
  const panelId = `history-${idea.id}`
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[#2D0000]">{idea.angle || 'Untitled idea'}</p>
          <p className="mt-0.5 text-[11.5px] text-[#3a2424]">
            {channels.map(channelLabel).join(', ') || 'No channels'}
            {idea.createdAt ? ` · ${formatDate(idea.createdAt)}` : ''}
          </p>
        </div>
        <AiDraftBadge />
        <IdeaStatus status={idea.status} />
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => setExpanded((v) => !v)}
          className={`rounded-full px-2.5 py-1 text-[12px] font-semibold text-[#6d0808] hover:bg-[#6d0808]/[0.07] ${FOCUS_RING}`}
        >
          {expanded ? 'Hide' : 'View'}
        </button>
      </div>
      {expanded ? (
        <div id={panelId} className="mt-3">
          <IdeaCard idea={idea} onChanged={onChanged} onError={onError} />
        </div>
      ) : null}
    </li>
  )
}

/** Earlier ideas with a status filter. `refreshKey` reloads after new ideas are made. */
export default function IdeaHistory({ refreshKey, onChanged, onError, isOwner }) {
  const [status, setStatus] = useState('')
  const [ideas, setIdeas] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await listIdeas(status)
      setIdeas(res.ideas || [])
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [status])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  const handleChanged = (updated, message) => {
    setIdeas((prev) => (prev || []).map((i) => (i.id === updated.id ? { ...i, ...updated } : i)))
    onChanged?.(updated, message)
  }

  return (
    <section className={`${CARD} p-4 sm:p-5`} aria-labelledby="ai-history-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="ai-history-title" className={`${HEADING} text-lg`}>Earlier ideas</h2>
          <p className="text-[12.5px] text-[#3a2424]">Everything the AI drafted for you, newest first.</p>
        </div>
        <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.value || 'all'}
              type="button"
              aria-pressed={status === f.value}
              onClick={() => setStatus(f.value)}
              className={`rounded-full border px-3 py-1 text-[12px] font-semibold ${FOCUS_RING} ${
                status === f.value ? 'border-[#6d0808] bg-[#6d0808] text-[#eeead7]' : 'border-[#757D6F]/30 bg-white text-[#2e2a28] hover:bg-[#eeead7]/60'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3" aria-live="polite" aria-busy={loading}>
        {loading && !ideas ? (
          <div className="space-y-3 py-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-4 flex-1 animate-pulse !bg-[#eeead7]" />
                <Skeleton className="h-5 w-20 animate-pulse !bg-[#eeead7]" />
              </div>
            ))}
          </div>
        ) : null}
        {error ? <AiErrorState error={error} isOwner={isOwner} onRetry={load} /> : null}
        {!error && ideas && ideas.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#3a2424]">
            {status ? 'No ideas with this status yet.' : 'No ideas yet. Generate your first set above.'}
          </p>
        ) : null}
        {!error && ideas && ideas.length > 0 ? (
          <ul className="divide-y divide-[#757D6F]/15">
            {ideas.map((idea) => (
              <HistoryRow key={idea.id} idea={idea} onChanged={handleChanged} onError={onError} />
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  )
}

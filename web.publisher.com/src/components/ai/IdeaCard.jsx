import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AiDraftBadge, CARD, HEADING, INPUT, PILL_PRIMARY, PILL_SECONDARY, FOCUS_RING, formatDate } from './aiUi'
import TagEditor from './TagEditor'
import ChannelCopyField from './ChannelCopyField'
import { CHANNEL_LIMITS, approveIdea, publishedLength, rejectIdea, updateIdea } from '../../lib/aiApi'
import { datetimeLocalToISO, toDatetimeLocalValue } from '../../lib/scheduleUtils'

/** Server idea statuses: draft (waiting for review), approved (saved to Drafts), scheduled, rejected. */
const STATUS_COPY = {
  draft: { label: 'Waiting for review', className: 'border-[#757D6F]/25 bg-[#F7F7F7] text-[#3a2424]' },
  approved: { label: 'Saved as draft', className: 'border-[#5a6b52]/30 bg-[#5a6b52]/10 text-[#3f4c39]' },
  scheduled: { label: 'Scheduled', className: 'border-[#6d0808]/25 bg-[#6d0808]/[0.07] text-[#6d0808]' },
  rejected: { label: 'Rejected', className: 'border-[#757D6F]/20 bg-white text-[#8a9187]' },
}

export function IdeaStatus({ status }) {
  const copy = STATUS_COPY[status] || { label: status || 'Waiting for review', className: STATUS_COPY.draft.className }
  return <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${copy.className}`}>{copy.label}</span>
}

function isOpen(status) {
  return !status || status === 'draft'
}

function nextHour() {
  const d = new Date(Date.now() + 60 * 60 * 1000)
  d.setMinutes(0, 0, 0)
  return toDatetimeLocalValue(d)
}

/** One AI idea: editable copy per channel, tags, and approve / schedule / reject. */
export default function IdeaCard({ idea, onChanged, onError }) {
  const [copy, setCopy] = useState(() => ({ ...(idea.copy || {}) }))
  const [tags, setTags] = useState(() => [...(idea.tags || [])])
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState('')
  const [scheduling, setScheduling] = useState(false)
  const [when, setWhen] = useState(nextHour)
  const [outcome, setOutcome] = useState(null)
  const open = isOpen(idea.status) && !outcome
  const channels = Object.keys(copy)
  const overLimit = channels.some((c) => publishedLength(c, copy[c] || '', tags) > (CHANNEL_LIMITS[c] ?? Infinity))
  const base = `idea-${idea.id}`

  const saveEdits = async () => {
    if (!dirty) return idea
    const res = await updateIdea(idea.id, { copy, tags })
    setDirty(false)
    return res.idea || { ...idea, copy, tags }
  }

  const run = async (kind) => {
    setBusy(kind)
    try {
      if (kind === 'save') {
        const saved = await saveEdits()
        onChanged?.(saved, 'Edits saved.')
      } else if (kind === 'reject') {
        await rejectIdea(idea.id)
        setOutcome({ kind: 'rejected' })
        onChanged?.({ ...idea, copy, tags, status: 'rejected' }, 'Idea rejected.')
      } else {
        const iso = kind === 'schedule' ? datetimeLocalToISO(when) : undefined
        if (kind === 'schedule' && (!iso || new Date(iso) <= new Date())) {
          onError?.({ message: 'Pick a date and time in the future.' })
          return
        }
        await saveEdits()
        const res = await approveIdea(idea.id, { channels, scheduledAt: iso })
        const status = res.kind === 'scheduled' ? 'scheduled' : 'approved'
        setOutcome({ kind: status, at: iso })
        setScheduling(false)
        onChanged?.({ ...idea, copy, tags, status }, status === 'scheduled' ? `Scheduled for ${formatDate(iso, true)}.` : 'Saved to Drafts.')
      }
    } catch (err) {
      onError?.(err)
    } finally {
      setBusy('')
    }
  }

  return (
    <article className={`${CARD} p-4 sm:p-5`} aria-labelledby={`${base}-angle`}>
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <AiDraftBadge />
            <IdeaStatus status={outcome?.kind || idea.status} />
          </div>
          <h3 id={`${base}-angle`} className={`${HEADING} text-base leading-snug`}>{idea.angle || 'Untitled idea'}</h3>
        </div>
      </header>

      <div className="mt-3 space-y-3">
        {channels.map((c) => (
          <ChannelCopyField
            key={c}
            id={`${base}-${c}`}
            channel={c}
            value={copy[c] || ''}
            tags={tags}
            disabled={!open}
            onChange={(v) => {
              setCopy((prev) => ({ ...prev, [c]: v }))
              setDirty(true)
            }}
          />
        ))}
        <TagEditor
          id={`${base}-tags`}
          tags={tags}
          disabled={!open}
          onChange={(next) => {
            setTags(next)
            setDirty(true)
          }}
        />
      </div>

      {outcome?.kind === 'approved' ? (
        <p className="mt-3 text-[13px] text-[#3f4c39]">
          Saved as a draft. <Link to="/drafts" className={`rounded-sm font-semibold text-[#6d0808] underline ${FOCUS_RING}`}>Open Drafts</Link>
        </p>
      ) : null}
      {outcome?.kind === 'scheduled' ? (
        <p className="mt-3 text-[13px] text-[#2D0000]">
          Scheduled for {formatDate(outcome.at, true)}. <Link to="/scheduled" className={`rounded-sm font-semibold text-[#6d0808] underline ${FOCUS_RING}`}>Open Scheduled</Link>
        </p>
      ) : null}

      {open ? (
        <div className="mt-4 border-t border-[#757D6F]/15 pt-3">
          {scheduling ? (
            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="sm:w-64">
                <label htmlFor={`${base}-when`} className="mb-1 block text-xs font-semibold text-[#2e2a28]">Publish on</label>
                <input
                  id={`${base}-when`}
                  type="datetime-local"
                  value={when}
                  min={toDatetimeLocalValue(new Date())}
                  onChange={(e) => setWhen(e.target.value)}
                  className={INPUT}
                />
              </div>
              <div className="flex gap-2">
                <button type="button" className={PILL_PRIMARY} disabled={Boolean(busy) || overLimit || !when} onClick={() => run('schedule')}>
                  {busy === 'schedule' ? 'Scheduling...' : 'Approve and schedule'}
                </button>
                <button type="button" className={PILL_SECONDARY} onClick={() => setScheduling(false)} disabled={Boolean(busy)}>
                  Cancel
                </button>
              </div>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {!scheduling ? (
              <>
                <button type="button" className={PILL_PRIMARY} disabled={Boolean(busy) || overLimit} onClick={() => run('approve')}>
                  {busy === 'approve' ? 'Saving...' : 'Approve as draft'}
                </button>
                <button type="button" className={PILL_SECONDARY} disabled={Boolean(busy) || overLimit} onClick={() => setScheduling(true)}>
                  Schedule
                </button>
              </>
            ) : null}
            {dirty ? (
              <button type="button" className={PILL_SECONDARY} disabled={Boolean(busy)} onClick={() => run('save')}>
                {busy === 'save' ? 'Saving...' : 'Save edits'}
              </button>
            ) : null}
            <button
              type="button"
              className={`${PILL_SECONDARY} sm:ml-auto`}
              disabled={Boolean(busy)}
              onClick={() => run('reject')}
            >
              {busy === 'reject' ? 'Rejecting...' : 'Reject'}
            </button>
          </div>
          {overLimit ? <p className="mt-2 text-xs font-semibold text-[#6d0808]">A post is over its limit (tags count too). Shorten the copy or remove tags to approve.</p> : null}
        </div>
      ) : null}
    </article>
  )
}

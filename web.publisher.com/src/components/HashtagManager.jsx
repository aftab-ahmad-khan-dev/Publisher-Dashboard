import { useState, useRef } from 'react'
import { PLATFORM_META, PLATFORM_ORDER } from '../lib/constants'

const MAX_TAGS = 30

const PLATFORM_TOGGLES = PLATFORM_ORDER.filter((key) => !PLATFORM_META[key]?.marketplace).map((key) => ({
  key,
  label: PLATFORM_META[key].short,
  active:
    key === 'instagram'
      ? 'bg-gradient-to-r from-[#E1306C] to-[#F77737] text-white'
      : `${PLATFORM_META[key].color} text-white`,
}))

export default function HashtagManager({
  hashtags,
  hashtagCounts,
  addHashtag,
  removeHashtag,
  toggleHashtagPlatform,
}) {
  const [input, setInput] = useState('')
  const inputRef = useRef(null)
  const atLimit = (hashtags?.length || 0) >= MAX_TAGS

  const submit = () => {
    if (atLimit) return
    const parts = input.split(/[\s,]+/).filter(Boolean)
    parts.forEach((p) => {
      if ((hashtags?.length || 0) < MAX_TAGS) addHashtag(p)
    })
    setInput('')
  }

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      submit()
    }
  }

  const summary = PLATFORM_ORDER.map(
    (key) => hashtagCounts?.[key] > 0 && `${hashtagCounts[key]} on ${PLATFORM_META[key].label}`,
  )
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="composer-section space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="composer-section-title mb-0">Hashtags</p>
        <span className="text-[11px] font-semibold tabular-nums text-[#2D0000]">
          {hashtags?.length || 0} / {MAX_TAGS}
        </span>
      </div>
      <p className="text-[11px] font-semibold text-[#2D0000]">Skipped on Reddit · toggle per network</p>

      {hashtags?.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {hashtags.map((h) => (
            <div
              key={h.id}
              className="flex flex-wrap items-center gap-1 rounded-full border border-[#757D6F]/25 bg-[#eeead7] py-1 pl-3 pr-1"
            >
              <span className="text-sm font-semibold text-[#2D0000]">{h.tag}</span>
              <div className="flex gap-0.5 px-1">
                {PLATFORM_TOGGLES.map(({ key, label, active }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleHashtagPlatform(h.id, key)}
                    title={`Toggle ${PLATFORM_META[key]?.label || label}`}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition-colors ${
                      h.platforms[key] ? active : 'bg-white/80 text-[#2D0000]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => removeHashtag(h.id)}
                className="rounded-full p-1 text-[#2D0000] hover:bg-[#6d0808]/10"
                aria-label={`Remove ${h.tag}`}
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      ) : null}

      <div className="flex gap-2">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          disabled={atLimit}
          placeholder="# Add hashtag and press Enter…"
          className="saas-input flex-1"
        />
        <button type="button" onClick={submit} disabled={atLimit || !input.trim()} className="btn-secondary px-4 py-2 text-sm">
          Add
        </button>
      </div>

      <p className="text-[11px] font-semibold text-[#2D0000]">
        {summary || 'No hashtags yet. Add tags, then toggle which platforms get them.'}
      </p>
    </div>
  )
}

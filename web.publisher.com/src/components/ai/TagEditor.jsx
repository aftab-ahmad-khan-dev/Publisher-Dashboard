import { useState } from 'react'
import { FOCUS_RING } from './aiUi'

const MAX_TAGS = 10

function clean(raw) {
  return raw.trim().replace(/^#+/, '').replace(/\s+/g, '')
}

/** Editable tag chips: Enter or comma adds, the x button removes. */
export default function TagEditor({ id, tags, onChange, disabled }) {
  const [draft, setDraft] = useState('')

  const add = () => {
    const tag = clean(draft).slice(0, 40)
    if (tag && tags.length < MAX_TAGS && !tags.some((t) => t.toLowerCase() === tag.toLowerCase())) onChange([...tags, tag])
    setDraft('')
  }

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      add()
    } else if (e.key === 'Backspace' && !draft && tags.length) {
      onChange(tags.slice(0, -1))
    }
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#3a2424]">
        Tags
      </label>
      <div className="flex flex-wrap items-center gap-1.5 rounded-[4px] border border-[#757D6F]/25 bg-white p-1.5">
        {tags.map((tag) => (
          <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-[#eeead7] py-0.5 pl-2.5 pr-1 text-[12px] font-semibold text-[#2D0000]">
            #{tag}
            {!disabled ? (
              <button
                type="button"
                onClick={() => onChange(tags.filter((t) => t !== tag))}
                className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[#3a2424] hover:bg-[#6d0808]/10 hover:text-[#6d0808] ${FOCUS_RING}`}
                aria-label={`Remove tag ${tag}`}
              >
                <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
                  <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            ) : null}
          </span>
        ))}
        {!disabled ? (
          <input
            id={id}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            onBlur={() => draft && add()}
            placeholder={tags.length >= MAX_TAGS ? 'Up to 10 tags' : tags.length ? 'Add tag' : 'Add a tag and press Enter'}
            className="min-w-[8rem] flex-1 rounded-sm border-0 bg-transparent px-1 py-0.5 text-[12.5px] text-[#1a1a1a] outline-none placeholder:text-[#8a9187] focus-visible:ring-2 focus-visible:ring-[#6d0808]/40"
          />
        ) : null}
      </div>
    </div>
  )
}

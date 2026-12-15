import { useState } from 'react'
import { CARD, HEADING, INPUT, LABEL, PILL_PRIMARY, FOCUS_RING, formatNumber } from './aiUi'
import { TONES, channelLabel } from '../../lib/aiApi'
import PlatformIcon from '../PlatformIcon'
import { PLATFORM_META } from '../../lib/constants'

const ICON_PLATFORMS = new Set([
  'instagram',
  'facebook',
  'linkedin',
  'x',
  'threads',
  'youtube',
  'reddit',
  'pinterest',
  'quora',
  'tiktok',
  'gmail',
])

const MODE_COPY = {
  writer: {
    title: 'Create content',
    blurb: 'Describe what you want to post about. You review every idea before anything goes out.',
    topicLabel: 'Topic / Prompt',
    placeholder: 'e.g. Our new winter oud collection, gifting ideas for December',
    generateLabel: 'Generate',
  },
  video_script: {
    title: 'Video script',
    blurb: 'Generate short-form scripts with hook, scenes and CTA. Review before you film or post.',
    topicLabel: 'Video topic',
    placeholder: 'e.g. 30-second reel unboxing our new leather wallet for Etsy shoppers',
    generateLabel: 'Generate scripts',
  },
  product_description: {
    title: 'Product description',
    blurb: 'Write marketplace-ready listing copy for Etsy, eBay, Gumroad and similar stores.',
    topicLabel: 'Product details',
    placeholder: 'e.g. Handmade leather card holder, vegetable-tanned, fits 6 cards, gift-ready',
    generateLabel: 'Generate listings',
  },
}

/** Topic, channels, tone and idea count; calls onGenerate with the request body. */
export default function IdeaForm({
  channelOptions,
  defaultSelected,
  credits,
  busy,
  blocked,
  onGenerate,
  mode = 'writer',
}) {
  const [topic, setTopic] = useState('')
  const [selected, setSelected] = useState(() => new Set(defaultSelected))
  const [tone, setTone] = useState(TONES[0])
  const [count, setCount] = useState(3)
  const [touched, setTouched] = useState(false)
  const copy = MODE_COPY[mode] || MODE_COPY.writer

  // One post pack covers the whole request, whatever the idea count.
  const totalCost = credits?.costs?.postPack ?? null
  const balance = credits?.balance ?? null
  const short = totalCost != null && balance != null && totalCost > balance
  const topicMissing = topic.trim().length < 3
  const noChannels = selected.size === 0

  const toggle = (id) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const submit = (e) => {
    e.preventDefault()
    setTouched(true)
    if (topicMissing || noChannels || busy || blocked) return
    onGenerate({
      topic: topic.trim(),
      channels: channelOptions.filter((c) => selected.has(c)),
      tone: tone.toLowerCase(),
      count,
      mode,
    })
  }

  return (
    <form onSubmit={submit} className={`${CARD} space-y-4 p-4 sm:p-5`} aria-labelledby="ai-form-title" noValidate>
      <div>
        <h2 id="ai-form-title" className={`${HEADING} text-lg`}>
          {copy.title}
        </h2>
        <p className="mt-0.5 text-[12.5px] font-semibold text-[#2D0000]">{copy.blurb}</p>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label htmlFor="ai-topic" className={`${LABEL} mb-0`}>
            {copy.topicLabel} <span className="text-[#6d0808]">*</span>
          </label>
          <span className="text-[11px] font-semibold tabular-nums text-[#2D0000]">{topic.length} / 500</span>
        </div>
        <textarea
          id="ai-topic"
          rows={3}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder={copy.placeholder}
          className={INPUT}
          aria-invalid={touched && topicMissing}
          aria-describedby={touched && topicMissing ? 'ai-topic-err' : undefined}
          maxLength={500}
        />
        {touched && topicMissing ? (
          <p id="ai-topic-err" className="mt-1 text-xs font-semibold text-[#6d0808]">Add a topic of at least 3 characters.</p>
        ) : null}
      </div>

      <fieldset>
        <legend className={LABEL}>Channels</legend>
        <div className="flex flex-wrap gap-2">
          {channelOptions.map((id) => {
            const on = selected.has(id)
            const hasIcon = ICON_PLATFORMS.has(id) && PLATFORM_META[id]
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[12.5px] font-semibold transition-colors ${FOCUS_RING} ${
                  on
                    ? 'border-[#6d0808] bg-[#6d0808] text-[#eeead7]'
                    : 'border-[#757D6F]/35 bg-white text-[#2D0000] hover:bg-[#eeead7]/60'
                }`}
              >
                {hasIcon ? (
                  <PlatformIcon platform={id} size="sm" className="!ring-0" />
                ) : (
                  <span
                    className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold ${
                      on ? 'bg-[#eeead7] text-[#2D0000]' : 'bg-[#6d0808] text-[#eeead7]'
                    }`}
                    aria-hidden
                  >
                    {channelLabel(id).slice(0, 1)}
                  </span>
                )}
                {channelLabel(id)}
              </button>
            )
          })}
        </div>
        {touched && noChannels ? <p className="mt-1 text-xs font-semibold text-[#6d0808]">Pick at least one channel.</p> : null}
      </fieldset>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="ai-tone" className={LABEL}>Tone</label>
          <select id="ai-tone" value={tone} onChange={(e) => setTone(e.target.value)} className={INPUT}>
            {TONES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ai-count" className={LABEL}>Number of ideas</label>
          <select id="ai-count" value={count} onChange={(e) => setCount(Number(e.target.value))} className={INPUT}>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-2 border-t border-[#757D6F]/15 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[12.5px] text-[#3a2424]" id="ai-cost-note">
          {totalCost != null ? (
            <>
              Costs <strong className="text-[#2D0000]">{formatNumber(totalCost)} credits</strong>
              {' '}for this set of ideas
              {balance != null ? <>. You have<strong className="text-[#2D0000]">{formatNumber(balance)}</strong> left.</> : null}
            </>
          ) : (
            'Credit cost shows here once your balance loads.'
          )}
        </p>
        <button
          type="submit"
          className={PILL_PRIMARY}
          disabled={busy || blocked || short}
          aria-describedby="ai-cost-note"
        >
          {busy
            ? 'Generating...'
            : totalCost != null
              ? `${copy.generateLabel} (${formatNumber(totalCost)} credits)`
              : copy.generateLabel}
        </button>
      </div>
      {short ? (
        <p className="text-xs font-semibold text-[#6d0808]">Not enough credits left. Add a top-up pack in Billing or wait for your monthly reset.</p>
      ) : null}
    </form>
  )
}

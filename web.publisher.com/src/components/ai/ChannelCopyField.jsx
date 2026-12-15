import { CHANNEL_LIMITS, NO_TAG_CHANNELS, channelLabel, publishedLength } from '../../lib/aiApi'
import { INPUT } from './aiUi'

function counterTone(length, limit) {
  if (length > limit) return 'text-[#6d0808] font-bold'
  if (length >= limit * 0.9) return 'text-[#b45309] font-semibold'
  return 'text-[#3a2424]'
}

/** Editable post text for one channel with a live character counter. */
export default function ChannelCopyField({ id, channel, value, tags = [], onChange, disabled }) {
  const limit = CHANNEL_LIMITS[channel] || 5000
  const length = publishedLength(channel, value, tags)
  const withTags = tags.length > 0 && !NO_TAG_CHANNELS.includes(channel)
  const over = length > limit
  const counterId = `${id}-count`

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-[11px] font-bold uppercase tracking-wider text-[#3a2424]">
          {channelLabel(channel)}
        </label>
        <span id={counterId} className={`font-mono text-[11px] tabular-nums ${counterTone(length, limit)}`}>
          {length.toLocaleString()} / {limit.toLocaleString()}
          {withTags ? <span className="font-sans"> incl. tags</span> : null}
          <span className="sr-only">{over ? ` characters, ${length - limit} over the limit` : ' characters used'}</span>
        </span>
      </div>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        readOnly={disabled}
        rows={channel === 'x' ? 3 : 4}
        aria-describedby={counterId}
        aria-invalid={over}
        className={`${INPUT} resize-y leading-relaxed ${over ? '!border-[#6d0808]' : ''} ${disabled ? 'bg-[#F7F7F7] text-[#3a2424]' : ''}`}
      />
    </div>
  )
}

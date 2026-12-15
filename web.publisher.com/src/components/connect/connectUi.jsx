import PlatformIcon from '../PlatformIcon'
import { PLATFORM_META } from '../../lib/constants'

/** Visible keyboard focus (the global stylesheet removes the outline on buttons). */
export const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d0808]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-white'

export const GROUP_ORDER = ['Social', 'Email and Google', 'Marketplace', 'Guided']

export const GROUP_COPY = {
  Social: 'Publish to your social channels.',
  'Email and Google': 'Send campaigns and use Calendar and Sheets.',
  Marketplace: 'Sync catalog products to Whop, Etsy, Gumroad and eBay.',
  Guided: 'Set up by hand, with step-by-step help.',
}

const STATUS_COPY = {
  connected: { label: 'Connected', dot: 'bg-[#6d0808]', className: 'border-[#6d0808]/25 bg-[#6d0808]/[0.07] text-[#6d0808]' },
  needs_reconnect: { label: 'Needs attention', dot: 'bg-amber-500', className: 'border-amber-300 bg-amber-50 text-amber-800' },
  incomplete: { label: 'Setup incomplete', dot: 'bg-amber-500', className: 'border-amber-300 bg-amber-50 text-amber-800' },
  not_connected: { label: 'Not connected', dot: 'bg-[#757D6F]/60', className: 'border-[#757D6F]/25 bg-[#F7F7F7] text-[#3a2424]' },
  not_applicable: { label: 'Guide', dot: 'bg-[#757D6F]/60', className: 'border-[#757D6F]/25 bg-[#eeead7]/60 text-[#3a2424]' },
  unavailable: { label: 'Coming soon', dot: 'bg-[#757D6F]/40', className: 'border-[#757D6F]/20 bg-white text-[#8a9187]' },
}

export function statusOf(channel) {
  return channel.available ? channel.status : 'unavailable'
}

export function StatusChip({ status }) {
  const copy = STATUS_COPY[status] || STATUS_COPY.not_connected
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${copy.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${copy.dot}`} aria-hidden />
      {copy.label}
    </span>
  )
}

const TILES = {
  tiktok: { text: 'T', className: 'bg-[#111] text-white' },
  x: { text: 'X', className: 'bg-[#111] text-white' },
  google: { text: 'G', className: 'bg-white text-[#4285F4] ring-1 ring-[#757D6F]/25' },
  whop: { text: 'W', className: 'bg-[#FA4616] text-white' },
  etsy: { text: 'E', className: 'bg-[#F56400] text-white' },
  gumroad: { text: 'G', className: 'bg-[#FF90E8] text-[#111]' },
  ebay: { text: 'e', className: 'bg-[#E53238] text-white' },
}

export function IntegrationIcon({ id }) {
  const platform = id === 'linkedin-export' ? 'linkedin' : id
  if (PLATFORM_META[platform]) return <PlatformIcon platform={platform} size="lg" shape="squircle" />
  const tile = TILES[id] || { text: id.slice(0, 1).toUpperCase(), className: 'bg-[#6d0808] text-white' }
  return (
    <span
      aria-hidden
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[28%] font-[family-name:var(--font-display)] text-base font-bold ${tile.className}`}
    >
      {tile.text}
    </span>
  )
}

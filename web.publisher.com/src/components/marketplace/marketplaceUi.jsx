import { STORE_LABELS } from '../../lib/marketplaceApi'
import { FOCUS_RING } from '../connect/connectUi'

export { FOCUS_RING }
export const CARD = 'rounded-[4px] border border-[#757D6F]/20 bg-white'
export const HEADING = 'font-[family-name:var(--font-display)] font-extrabold tracking-tight text-[#2D0000]'
export const PILL_PRIMARY = `inline-flex items-center justify-center gap-2 rounded-full bg-[#6d0808] px-4 py-2 text-sm font-semibold text-[#eeead7] transition-colors hover:bg-[#520606] disabled:cursor-not-allowed disabled:opacity-55 ${FOCUS_RING}`
export const PILL_SECONDARY = `inline-flex items-center justify-center gap-2 rounded-full border border-[#757D6F]/35 bg-white px-3.5 py-1.5 text-sm font-medium text-[#2D0000] transition-colors hover:bg-[#F7F7F7] disabled:cursor-not-allowed disabled:opacity-55 ${FOCUS_RING}`
export const INPUT = `w-full rounded-[4px] border border-[#757D6F]/35 bg-white px-3 py-2 text-sm text-[#1a1a1a] placeholder:text-[#8a9187] ${FOCUS_RING}`
export const LABEL = 'mb-1.5 block text-xs font-semibold text-[#2e2a28]'

export function storeLabel(id) {
  return STORE_LABELS[id] || (id ? id.charAt(0).toUpperCase() + id.slice(1) : '')
}

const STATUS_CHIP = {
  synced: 'border-emerald-700/25 bg-emerald-50 text-emerald-900',
  pending: 'border-[#757D6F]/30 bg-[#eeead7] text-[#3a2424]',
  error: 'border-[#6d0808]/30 bg-[#6d0808]/[0.06] text-[#6d0808]',
  coming_soon: 'border-[#757D6F]/25 bg-[#F7F7F7] text-[#3a2424]',
  out_of_date: 'border-amber-300 bg-amber-50 text-amber-900',
}

export function StatusChip({ status, children }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide ${STATUS_CHIP[status] || STATUS_CHIP.pending}`}
    >
      {children}
    </span>
  )
}

export function listingChip(listing) {
  if (!listing) return null
  if (listing.outOfDate) return { status: 'out_of_date', label: 'Out of date' }
  if (listing.status === 'synced') return { status: 'synced', label: 'Synced' }
  if (listing.status === 'error') return { status: 'error', label: 'Error' }
  return { status: 'pending', label: 'Pending' }
}

export function formatMoney(price, currency = 'USD') {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(price)
  } catch {
    return `${currency} ${Number(price).toFixed(2)}`
  }
}

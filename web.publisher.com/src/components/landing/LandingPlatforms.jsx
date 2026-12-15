import PlatformIcon from '../PlatformIcon'
import { GmailIcon } from './LandingIcons'
import { PLATFORMS } from './landingData'

function PlatformTile({ p, size = '2xl' }) {
  if (p.key === 'gmail') {
    const box = size === '2xl' ? 'h-14 w-14' : 'h-12 w-12'
    const ico = size === '2xl' ? 'h-7 w-7' : 'h-6 w-6'
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-[28%] bg-white shadow-sm ring-1 ring-[#757D6F]/25 ${box}`}
      >
        <GmailIcon className={ico} />
      </span>
    )
  }
  return <PlatformIcon platform={p.key} size={size} shape="squircle" />
}

export function LandingPlatformTile({ p, size }) {
  return <PlatformTile p={p} size={size} />
}

export default function LandingPlatforms() {
  return (
    <section id="platforms" className="mx-auto max-w-5xl px-6 py-16 sm:py-20">
      <p className="text-center text-xs font-semibold uppercase tracking-[0.15em] text-[#3a2424]">
        Publish natively to
      </p>
      <div className="mt-10 flex flex-wrap items-end justify-center gap-x-8 gap-y-8 sm:gap-x-10">
        {PLATFORMS.map((p) => (
          <div key={p.key} className="flex w-[4.75rem] flex-col items-center gap-2.5 text-center sm:w-24">
            <PlatformTile p={p} />
            <div>
              <p className="font-display text-sm font-bold text-[#2D0000]">{p.label}</p>
              <p className="mt-0.5 text-[11px] text-[#3a2424]">{p.blurb}</p>
            </div>
          </div>
        ))}
      </div>
      <p className="mx-auto mt-10 max-w-2xl text-center text-sm text-[#3a2424]">
        Marketplace also syncs Shopify, WooCommerce, Etsy, eBay, Gumroad, and Whop from one catalog.
      </p>
    </section>
  )
}

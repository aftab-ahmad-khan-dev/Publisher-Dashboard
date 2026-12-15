import { PLATFORM_META } from '../lib/constants'

const ICONS = {
  instagram: (
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
  ),
  facebook: (
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  ),
  linkedin: (
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 114.127 0 2.062 2.062 0 01-2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  ),
  reddit: (
    <path d="M12 0A12 12 0 000 12a12 12 0 0012 12 12 12 0 0012-12A12 12 0 0012 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 01-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 01.042.52c0 2.694-3.03 4.87-7.004 4.87-3.976 0-7.004-2.176-7.004-4.87 0-.183.015-.366.042-.521a1.748 1.748 0 01-1.016-1.614c0-.968.786-1.754 1.754-1.754.483 0 .923.183 1.207.49 1.197-.855 2.85-1.42 4.674-1.488l-.877-4.114-2.597.547a1.125 1.125 0 01-1.249-1.249 1.25 1.25 0 011.249-1.25h.004c.688 0 1.249.561 1.249 1.25l.635 2.985 2.691.547A1.25 1.25 0 0117.01 4.744zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.688-.561-1.249-1.249-1.249zm-2.676 3.85a.75.75 0 00-.976.976 3.23 3.23 0 014.525 0 .75.75 0 00-.976-.976 1.726 1.726 0 01-2.573 0z" />
  ),
  quora: null,
  pinterest: (
    <path d="M12 0C5.373 0 0 5.372 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738a.36.36 0 0 1 .083.345c-.091.378-.293 1.194-.333 1.361-.052.22-.174.266-.401.16-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.632-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12C24 5.372 18.627 0 12 0z" />
  ),
  threads: (
    <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.74-1.762-.5-.589-1.272-.89-2.293-.897h-.013c-.799 0-1.882.22-2.578 1.286l-1.687-1.142c.997-1.526 2.673-2.376 4.523-2.376h.013c2.092 0 3.7.624 4.778 1.853.962 1.097 1.453 2.616 1.46 4.516.084.044.166.09.247.137 1.183.665 2.05 1.687 2.503 2.953.633 1.766.69 4.642-1.673 7.014-1.808 1.793-3.957 2.62-6.965 2.642zm1.07-13.066c-.18 0-.36.005-.54.014-1.836.105-2.78.967-2.722 2.149.062 1.18 1.13 1.732 2.45 1.66 1.213-.065 2.795-.535 3.062-3.658a10.5 10.5 0 0 0-2.25-.165z" />
  ),
  x: (
    <path d="M18.244 2H21.5l-7.5 8.57L22.5 22h-6.59l-5.16-6.74L5.1 22H1.84l8.02-9.16L1.5 2h6.75l4.66 6.2L18.244 2zm-1.16 18h1.82L7.08 3.95H5.13L17.084 20z" />
  ),
  shopify: null,
  woocommerce: null,
  tiktok: (
    <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .56.04.82.12v-3.4a6.27 6.27 0 00-.82-.05A6.34 6.34 0 003.15 15.3a6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.34-6.34V8.7a8.2 8.2 0 004.76 1.51V6.76a4.85 4.85 0 01-1-.07z" />
  ),
  youtube: (
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  ),
  gmail: null,
}

const SIZES = {
  '2xs': { box: 'h-3.5 w-3.5', icon: 'h-2 w-2', ring: 'ring-1' },
  xs: { box: 'h-5 w-5', icon: 'h-2.5 w-2.5', ring: 'ring-1' },
  sm: { box: 'h-7 w-7', icon: 'h-4 w-4', ring: 'ring-1' },
  md: { box: 'h-8 w-8', icon: 'h-[18px] w-[18px]', ring: 'ring-1' },
  lg: { box: 'h-10 w-10', icon: 'h-5 w-5', ring: 'ring-1' },
  xl: { box: 'h-12 w-12', icon: 'h-6 w-6', ring: 'ring-1' },
  '2xl': { box: 'h-14 w-14', icon: 'h-7 w-7', ring: 'ring-1' },
}

export default function PlatformIcon({ platform, size = 'sm', shape = 'circle', className = '' }) {
  const meta = PLATFORM_META[platform]
  if (!meta) return null

  const s = SIZES[size] || SIZES.sm
  const radius = shape === 'squircle' ? 'rounded-[28%]' : 'rounded-full'
  const BG = {
    instagram: 'platform-icon--instagram',
    facebook: 'platform-icon--facebook',
    linkedin: 'platform-icon--linkedin',
    reddit: 'platform-icon--reddit',
    quora: 'platform-icon--quora',
    pinterest: 'platform-icon--pinterest',
    threads: 'platform-icon--threads',
    x: 'platform-icon--x',
    shopify: 'platform-icon--shopify',
    woocommerce: 'platform-icon--woocommerce',
    etsy: 'platform-icon--etsy',
    gumroad: 'platform-icon--gumroad',
    whop: 'platform-icon--whop',
    ebay: 'platform-icon--ebay',
    tiktok: 'platform-icon--tiktok',
    youtube: 'platform-icon--youtube',
    gmail: 'platform-icon--gmail bg-white',
  }
  const bg = BG[platform] || 'platform-icon--linkedin'
  const markText =
    size === '2xs' || size === 'xs' ? 'text-[7px] leading-none' : s.icon === 'h-3.5 w-3.5' ? 'text-sm' : 'text-base'
  const LETTER = {
    quora: 'Q',
    shopify: 'S',
    woocommerce: 'W',
    etsy: 'E',
    gumroad: 'G',
    whop: 'W',
    ebay: 'eB',
  }

  return (
    <span
      title={meta.label}
      className={`platform-icon keep-light inline-flex shrink-0 items-center justify-center ${radius} ${s.ring} ring-black/10 ${s.box} ${bg} ${className}`}
    >
      {LETTER[platform] ? (
        <span className={`font-display font-bold keep-light ${markText}`}>{LETTER[platform]}</span>
      ) : platform === 'gmail' ? (
        <svg className={s.icon} viewBox="0 0 24 24" aria-hidden>
          <path fill="#EA4335" d="M5 5h14a1 1 0 0 1 1 1v.4l-8 5.6-8-5.6V6a1 1 0 0 1 1-1Z" />
          <path fill="#34A853" d="M4 8.2V18a1 1 0 0 0 1 1h2V10.1L4 8.2Z" />
          <path fill="#FBBC04" d="M17 10.1V19h2a1 1 0 0 0 1-1V8.2l-3 1.9Z" />
          <path fill="#4285F4" d="M7 19V10.1l5 3.5 5-3.5V19H7Z" />
        </svg>
      ) : (
        <svg
          className={`${s.icon} keep-light`}
          viewBox="0 0 24 24"
          fill="#ffffff"
          aria-hidden
        >
          {ICONS[platform]}
        </svg>
      )}
    </span>
  )
}

/** Meta Suite header: Instagram + Facebook brand icons */
export function MetaSuiteIcons({ size = 'lg', className = '' }) {
  return (
    <div className={`flex items-center ${className}`}>
      <PlatformIcon platform="instagram" size={size} className="relative z-10" />
      <PlatformIcon platform="facebook" size={size} className="-ml-2 relative z-0" />
    </div>
  )
}

/**
 * Overlapping platform marks. Use `maxVisible` in tight layouts (calendar cells).
 */
export function PlatformIconGroup({ platforms, size = 'sm', maxVisible, className = '' }) {
  if (!platforms?.length) return null
  const list = [...new Set(platforms.filter(Boolean))]
  const limit = maxVisible != null ? maxVisible : list.length
  const shown = list.slice(0, limit)
  const extra = list.length - shown.length
  const overlap = size === '2xs' || size === 'xs' ? '-space-x-1' : '-space-x-1.5'

  return (
    <div className={`flex max-w-full items-center ${overlap} ${className}`}>
      {shown.map((p) => (
        <PlatformIcon key={p} platform={p} size={size} className="relative hover:z-10" />
      ))}
      {extra > 0 && (
        <span
          className={`relative z-10 inline-flex shrink-0 items-center justify-center rounded-full bg-[#6D0808] font-bold text-[#EEEAD7] ring-1 ring-black/10 ${
            size === '2xs' || size === 'xs'
              ? 'h-3.5 w-3.5 text-[7px]'
              : 'h-5 w-5 text-[9px]'
          }`}
          title={`+${extra} more`}
        >
          +{extra}
        </span>
      )}
    </div>
  )
}

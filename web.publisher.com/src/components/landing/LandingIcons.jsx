export function Icon({ name, className = 'h-6 w-6' }) {
  const paths = {
    compose: <path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />,
    schedule: (
      <>
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <path d="M16 2v4M8 2v4M3 10h18M9 16l2 2 4-4" />
      </>
    ),
    email: (
      <>
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m2 7 10 6 10-6" />
      </>
    ),
    bulk: (
      <>
        <path d="M12 3v12m0-12 4 4m-4-4-4 4" />
        <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
      </>
    ),
    workspace: (
      <>
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    repeat: (
      <path d="M17 2l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3" />
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    scattered: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
      </>
    ),
    inbox: (
      <>
        <path d="M22 12h-6l-2 3h-4l-2-3H2" />
        <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11Z" />
      </>
    ),
    check: <path d="M20 6 9 17l-5-5" />,
    shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />,
    bolt: <path d="M13 2 3 14h7l-1 8 10-12h-7l1-8Z" />,
  }
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {paths[name]}
    </svg>
  )
}

export function GmailIcon({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden>
      <path fill="#EA4335" d="M5 5h14a1 1 0 0 1 1 1v.4l-8 5.6-8-5.6V6a1 1 0 0 1 1-1Z" />
      <path fill="#34A853" d="M4 8.2V18a1 1 0 0 0 1 1h2V10.1L4 8.2Z" />
      <path fill="#FBBC04" d="M17 10.1V19h2a1 1 0 0 0 1-1V8.2l-3 1.9Z" />
      <path fill="#4285F4" d="M7 19V10.1l5 3.5 5-3.5V19H7Z" />
    </svg>
  )
}

export function Stars({ className = 'text-amber-500', size = 'text-sm' }) {
  return (
    <span className={`${className} ${size} tracking-wide`} aria-label="5 out of 5 stars">
      ★★★★★
    </span>
  )
}

export function TrustpilotMark() {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="flex h-5 w-5 items-center justify-center rounded-[3px] bg-[#00B67A] text-xs text-white">★</span>
      <span className="font-display text-sm font-bold text-[#2D0000]">Trustpilot</span>
    </span>
  )
}

export function GoogleMark() {
  const letters = [
    ['G', '#4285F4'],
    ['o', '#EA4335'],
    ['o', '#FBBC05'],
    ['g', '#4285F4'],
    ['l', '#34A853'],
    ['e', '#EA4335'],
  ]
  return (
    <span className="font-display text-sm font-bold tracking-tight">
      {letters.map(([l, c], i) => (
        <span key={`${l}${i}`} style={{ color: c }}>
          {l}
        </span>
      ))}
    </span>
  )
}

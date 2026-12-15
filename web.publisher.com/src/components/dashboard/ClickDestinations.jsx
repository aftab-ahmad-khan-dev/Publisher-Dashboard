/** Design bottom-center: Click destinations donut + legend. */
export default function ClickDestinations({ links = {} }) {
  const calendarPct = Number(links.calendarPct) || 0
  const portfolioPct = Number(links.portfolioPct) || 0
  const otherPct = Number(links.otherPct) || 0
  const websitePct = Math.max(0, 100 - calendarPct - portfolioPct - otherPct)

  const rows = [
    { label: 'Website / Landing', pct: websitePct || (links.total ? otherPct : 0), color: '#6d0808' },
    { label: 'Calendar / Booking', pct: calendarPct, color: '#a86a64' },
    { label: 'Portfolio', pct: portfolioPct, color: '#5a6b52' },
    { label: 'Other', pct: websitePct ? otherPct : Math.max(otherPct, 0), color: '#757D6F' },
  ].filter((r) => r.pct > 0)

  const total = Number(links.total) || 0
  const empty = !total
  let offset = 0
  const segments = rows.map((r) => {
    const start = offset
    offset += r.pct
    return { ...r, start }
  })
  const gradient = segments.length
    ? `conic-gradient(${segments.map((s) => `${s.color} ${s.start}% ${s.start + s.pct}%`).join(', ')})`
    : 'conic-gradient(#c4bfa8 0% 100%)'

  return (
    <section className="orbit-panel h-full">
      <h3 className="orbit-panel__title">Click destinations</h3>
      <p className="orbit-panel__desc mb-4">Where leads go after they open</p>
      {empty ? (
        <p className="py-8 text-center text-xs text-[#3a2424]">No tracked clicks yet.</p>
      ) : (
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          <div className="relative h-28 w-28 shrink-0 rounded-full" style={{ background: gradient }} aria-hidden>
            <div className="absolute inset-[22%] flex flex-col items-center justify-center rounded-full bg-white">
              <span className="text-lg font-extrabold tabular-nums text-[#2D0000]">{total}</span>
              <span className="text-[9px] font-semibold uppercase text-[#3a2424]">clicks</span>
            </div>
          </div>
          <ul className="w-full min-w-0 space-y-2">
            {(rows.length ? rows : [{ label: 'Other', pct: 100, color: '#757D6F' }]).map((row) => (
              <li key={row.label} className="flex items-center justify-between gap-2 text-xs">
                <span className="flex min-w-0 items-center gap-2 font-semibold text-[#2D0000]">
                  <i className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: row.color }} />
                  <span className="truncate">{row.label}</span>
                </span>
                <span className="tabular-nums text-[#3a2424]">{row.pct}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

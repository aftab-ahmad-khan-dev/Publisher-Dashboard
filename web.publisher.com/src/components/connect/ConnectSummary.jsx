import { Link } from 'react-router-dom'
import { FOCUS_RING, statusOf } from './connectUi'

function Tile({ label, value, hint, children }) {
  return (
    <div className="min-w-0 rounded-[4px] border border-[#757D6F]/20 bg-white/70 px-3.5 py-2.5">
      <p className="text-[10px] font-bold uppercase tracking-wider text-[#3a2424]">{label}</p>
      <p className="mt-0.5 font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-[#2D0000]">{value}</p>
      {hint ? <p className="text-[11.5px] leading-snug text-[#3a2424]">{hint}</p> : null}
      {children}
    </div>
  )
}

/** Summary strip: connected x of y, attention count, plan account limit used. */
export default function ConnectSummary({ data }) {
  const channels = (data?.channels || []).filter((c) => statusOf(c) !== 'unavailable' && c.status !== 'not_applicable')
  const connected = channels.filter((c) => c.status === 'connected').length
  const attention = channels.filter((c) => c.status === 'needs_reconnect' || c.status === 'incomplete').length
  const hasLimit = data?.limit > 0
  const full = hasLimit && data.used >= data.limit

  return (
    <section
      aria-label="Connection summary"
      className="grid grid-cols-1 gap-2 rounded-[4px] border border-[#757D6F]/20 bg-[#eeead7] p-2.5 sm:grid-cols-3"
    >
      <Tile label="Connected" value={`${connected} of ${channels.length}`} hint="Integrations ready to use" />
      <Tile
        label="Needs attention"
        value={attention}
        hint={attention ? 'Finish setup or reconnect below' : 'Nothing waiting on you'}
      />
      <Tile
        label="Plan accounts"
        value={hasLimit ? `${data.used} of ${data.limit}` : 'None'}
        hint={hasLimit ? 'One-click accounts (TikTok, X) used' : 'Your plan has no one-click accounts'}
      >
        {full || !hasLimit ? (
          <Link
            to="/billing"
            className={`mt-0.5 inline-flex rounded-sm text-[11.5px] font-semibold text-[#6d0808] hover:underline ${FOCUS_RING}`}
          >
            {hasLimit ? 'Need more accounts?' : 'See plans'}
          </Link>
        ) : null}
      </Tile>
    </section>
  )
}

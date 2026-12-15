import { Link } from 'react-router-dom'
import { FOCUS_RING } from '../connect/connectUi'

export { FOCUS_RING }

export const CARD = 'rounded-[4px] border border-[#757D6F]/20 bg-white'
export const HEADING = 'font-[family-name:var(--font-display)] font-extrabold tracking-tight text-[#2D0000]'
export const PILL_PRIMARY = `inline-flex items-center justify-center gap-2 rounded-full bg-[#6d0808] px-4 py-2 text-sm font-semibold text-[#eeead7] transition-colors hover:bg-[#520606] disabled:cursor-not-allowed disabled:opacity-55 ${FOCUS_RING}`
export const PILL_SECONDARY = `inline-flex items-center justify-center gap-2 rounded-full border border-[#757D6F]/35 bg-white px-3.5 py-1.5 text-sm font-medium text-[#2D0000] transition-colors hover:bg-[#F7F7F7] disabled:cursor-not-allowed disabled:opacity-55 ${FOCUS_RING}`
export const INPUT = `w-full rounded-[var(--radius-sm)] border border-[#757D6F]/35 bg-white px-3 py-2 text-sm font-medium text-[#2D0000] placeholder:text-[#3a2424] ${FOCUS_RING}`
export const LABEL = 'mb-1.5 block text-xs font-semibold text-[#2D0000]'
export const CARD_PAD = 'rounded-[var(--radius-md)] border border-[#757D6F]/22 bg-white p-4 shadow-[var(--shadow-panel)] sm:p-5'

/** Small marker on anything the AI wrote. */
export function AiDraftBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#6d0808]/25 bg-[#6d0808]/[0.07] px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-[#6d0808]">
      <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z" />
      </svg>
      AI draft
    </span>
  )
}

const TONE_STYLES = {
  info: 'border-[#757D6F]/25 bg-[#eeead7]/70 text-[#2D0000]',
  warn: 'border-amber-300 bg-amber-50 text-amber-900',
  danger: 'border-[#6d0808]/30 bg-[#6d0808]/[0.06] text-[#2D0000]',
}

/** Banner for alerts and setup states. `role` defaults to status so screen readers hear it once. */
export function Notice({ tone = 'info', title, children, action, role = 'status' }) {
  return (
    <div role={role} className={`flex flex-col gap-2 rounded-[4px] border p-4 sm:flex-row sm:items-center sm:justify-between ${TONE_STYLES[tone]}`}>
      <div className="min-w-0">
        {title ? <p className="text-sm font-bold">{title}</p> : null}
        {children ? <div className="mt-0.5 text-[13px] leading-relaxed">{children}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}

export function BillingLink({ children = 'Go to Billing' }) {
  return (
    <Link to="/billing" className={PILL_SECONDARY}>
      {children}
    </Link>
  )
}

/** Error box with a retry button. */
export function ErrorRetry({ message, onRetry }) {
  return (
    <Notice
      tone="danger"
      role="alert"
      title="Something went wrong"
      action={
        onRetry ? (
          <button type="button" className={PILL_SECONDARY} onClick={onRetry}>
            Try again
          </button>
        ) : null
      }
    >
      {message}
    </Notice>
  )
}

/** Shows the right message for a coded API error, or null when the code is not special. */
export function AiErrorState({ error, isOwner, onRetry }) {
  if (!error) return null
  if (error.code === 'AI_NOT_CONFIGURED') {
    return (
      <Notice tone="info" title="AI is not set up yet">
        {isOwner
          ? 'Add the AI provider key on the server to turn on the AI studio. Nothing else in your workspace is affected.'
          : 'The AI studio is not switched on for this workspace yet. Your other tools keep working as normal.'}
      </Notice>
    )
  }
  if (error.code === 'CREDITS_EXHAUSTED') {
    return (
      <Notice tone="warn" role="alert" title="You have used all your AI credits" action={<BillingLink>Get more credits</BillingLink>}>
        AI actions are paused until your credits reset or you add a top-up pack. Scheduled posts keep publishing.
      </Notice>
    )
  }
  if (error.code === 'PLAN_REQUIRED') {
    return (
      <Notice tone="warn" role="alert" title="Your plan does not include this" action={<BillingLink>See plans</BillingLink>}>
        Choose a plan with AI credits to use the AI studio.
      </Notice>
    )
  }
  if (error.code === 'NOT_AVAILABLE') {
    return (
      <Notice tone="info" title="Coming soon" action={onRetry ? <button type="button" className={PILL_SECONDARY} onClick={onRetry}>Check again</button> : null}>
        This part of the app is still being switched on. Please check back shortly.
      </Notice>
    )
  }
  return <ErrorRetry message={error.message} onRetry={onRetry} />
}

export function formatDate(value, withTime = false) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString(undefined, withTime
    ? { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }
    : { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatNumber(n) {
  return Number(n || 0).toLocaleString()
}

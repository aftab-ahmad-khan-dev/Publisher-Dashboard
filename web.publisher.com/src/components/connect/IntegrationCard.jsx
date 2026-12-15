import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import HowItWorks from './HowItWorks'
import CredentialForm from './CredentialForm'
import StoreCredentialForm from './StoreCredentialForm'
import { FOCUS_RING, IntegrationIcon, StatusChip, statusOf } from './connectUi'

const PILL = `!rounded-full !px-4 !py-1.5 text-[13px] ${FOCUS_RING}`

/** Which single primary action a card offers, from its method and status. */
function primaryAction(channel, status) {
  if (status === 'unavailable') return { kind: 'none', label: 'Not available yet' }
  if (channel.method === 'oneclick') {
    if (status === 'needs_reconnect') return { kind: 'connect', label: 'Reconnect' }
    if (status === 'connected') {
      // Google rides on the Gmail connection: disconnect lives on the Gmail card.
      return channel.connectVia ? { kind: 'connect', label: 'Reconnect' } : { kind: 'disconnect', label: 'Disconnect' }
    }
    return { kind: 'connect', label: '+ Connect' }
  }
  if (channel.method === 'store') {
    if (status === 'connected') return { kind: 'disconnect', label: 'Disconnect' }
    return { kind: 'setup', label: '+ Connect' }
  }
  if (channel.configSection && status === 'connected') return { kind: 'disconnect', label: 'Disconnect' }
  return { kind: 'setup', label: 'Set up' }
}

export default function IntegrationCard({ channel, busy, canAddAnother, onConnect, onDisconnect, onChanged }) {
  const status = statusOf(channel)
  const action = primaryAction(channel, status)
  const isTokenForm = Boolean(channel.configSection) && channel.method !== 'oneclick'
  const isStoreForm = channel.method === 'store'
  const [helpOpen, setHelpOpen] = useState(false)
  const [formOpen, setFormOpen] = useState(
    (Boolean(channel.configSection) && status !== 'connected' && (isTokenForm || channel.appReady === false)) ||
      (isStoreForm && status !== 'connected'),
  )
  const formRef = useRef(null)
  const names = (channel.accounts || []).map((a) => a.displayName).filter(Boolean)
  const helpId = `help-${channel.id}`
  const formId = `form-${channel.id}`

  const onPrimary = () => {
    if (action.kind === 'connect') return onConnect(channel)
    if (action.kind === 'disconnect') return onDisconnect(channel)
    if (channel.configSection || isStoreForm) {
      setFormOpen(true)
      requestAnimationFrame(() => formRef.current?.querySelector('input')?.focus())
    } else {
      setHelpOpen(true)
    }
  }

  const primaryClass = action.kind === 'disconnect' ? 'btn-secondary' : 'btn-primary'
  const busyLabel = busy === 'connect' ? 'Opening…' : busy === 'disconnect' ? 'Disconnecting…' : null

  return (
    <article
      aria-labelledby={`title-${channel.id}`}
      className="flex flex-col rounded-[4px] border border-[#757D6F]/22 bg-white p-4 shadow-[0_1px_2px_rgba(45,0,0,0.04)] transition-shadow hover:shadow-[0_4px_14px_rgba(45,0,0,0.06)]"
    >
      <div className="flex items-start gap-3">
        <IntegrationIcon id={channel.id} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <h3
              id={`title-${channel.id}`}
              className="font-[family-name:var(--font-display)] text-[15px] font-bold tracking-tight text-[#2D0000]"
            >
              {channel.label}
            </h3>
            <StatusChip status={status} />
          </div>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#3a2424]">{channel.description}</p>
        </div>
      </div>

      {names.length ? (
        <p className="mt-2.5 truncate text-[12px] font-medium text-[#2D0000]" title={names.join(', ')}>
          <span className="text-[#3a2424]">Account: </span>
          {names.join(', ')}
        </p>
      ) : null}

      {status === 'needs_reconnect' ? (
        <p className="mt-2 text-[12px] leading-relaxed text-amber-800">
          This account lost access. Connect it again to keep posting.
        </p>
      ) : null}

      {channel.appReady === false && status !== 'connected' ? (
        <p className="mt-2 text-[12px] leading-relaxed text-[#3a2424]">
          {channel.id === 'reddit'
            ? 'Save your subreddit below first. '
            : 'This needs a one-time app setup before Connect works. '}
          <Link to="/api-config" className={`rounded-sm font-semibold text-[#6d0808] hover:underline ${FOCUS_RING}`}>
            Add app keys in API Config
          </Link>
          .
        </p>
      ) : null}

      {channel.connectVia && status !== 'connected' ? (
        <p className="mt-2 text-[12px] leading-relaxed text-[#3a2424]">Connecting Gmail with Google turns this on too.</p>
      ) : null}

      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={`${primaryClass} ${PILL}`}
          onClick={onPrimary}
          disabled={action.kind === 'none' || Boolean(busy)}
          aria-controls={action.kind === 'setup' ? (channel.configSection ? formId : helpId) : undefined}
        >
          {busyLabel || action.label}
        </button>
        {canAddAnother && status === 'connected' && channel.countsTowardLimit ? (
          <button type="button" className={`btn-secondary ${PILL}`} onClick={() => onConnect(channel)} disabled={Boolean(busy)}>
            Add another
          </button>
        ) : null}
        {(channel.configSection && (!isTokenForm || status === 'connected')) || (isStoreForm && status === 'connected') ? (
          <button
            type="button"
            className={`rounded-full px-2.5 py-1.5 text-[12.5px] font-semibold text-[#6d0808] hover:bg-[#6d0808]/[0.06] ${FOCUS_RING}`}
            aria-expanded={formOpen}
            aria-controls={formId}
            onClick={() => setFormOpen((v) => !v)}
          >
            {formOpen ? 'Hide settings' : channel.id === 'reddit' ? 'Subreddit' : isStoreForm ? 'Update credentials' : 'Edit settings'}
          </button>
        ) : null}
        {channel.help ? (
          <button
            type="button"
            className={`ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[12.5px] font-semibold text-[#6d0808] hover:bg-[#6d0808]/[0.06] ${FOCUS_RING}`}
            aria-expanded={helpOpen}
            aria-controls={helpId}
            onClick={() => setHelpOpen((v) => !v)}
          >
            How it works
            <svg
              className={`h-3.5 w-3.5 transition-transform ${helpOpen ? 'rotate-180' : ''}`}
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden
            >
              <path d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" />
            </svg>
          </button>
        ) : null}
      </div>

      {formOpen && channel.configSection ? (
        <div id={formId}>
          <CredentialForm ref={formRef} section={channel.configSection} idPrefix={channel.id} onChanged={onChanged} />
        </div>
      ) : null}

      {formOpen && isStoreForm ? (
        <div id={formId}>
          <StoreCredentialForm ref={formRef} channel={channel} idPrefix={channel.id} onChanged={onChanged} />
        </div>
      ) : null}

      {helpOpen ? <HowItWorks id={helpId} help={channel.help} /> : null}
    </article>
  )
}

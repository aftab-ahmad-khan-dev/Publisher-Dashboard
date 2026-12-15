import { useState } from 'react'
import { Link } from 'react-router-dom'
import IntegrationCard from '../connect/IntegrationCard'
import ConfirmDialog from '../ConfirmDialog'
import { CARD, HEADING, PILL_SECONDARY, FOCUS_RING, storeLabel } from './marketplaceUi'
import { removeStoreCredentials } from '../../lib/marketplaceApi'
import { showToast } from '../../lib/toast'

/** Shape marketplace stores like Connect channels so we reuse the same card UX. */
export function storesAsChannels(stores) {
  return (stores || []).map((s) => ({
    id: s.id,
    label: storeLabel(s.id),
    description:
      s.id === 'whop'
        ? 'Listings and products on Whop.'
        : s.id === 'etsy'
          ? 'Listings and orders on Etsy.'
          : s.id === 'gumroad'
            ? 'Digital products on Gumroad.'
            : s.id === 'ebay'
              ? 'Inventory and offers on eBay.'
              : s.id === 'shopify'
                ? 'Products and catalog on Shopify.'
                : s.id === 'woocommerce'
                  ? 'Products on your WooCommerce store.'
                  : 'Sync products from Marketplace.',
    via: 'store',
    available: true,
    status: s.connected ? 'connected' : 'not_connected',
    accounts: s.connected && s.accountLabel ? [{ id: s.accountId || s.id, displayName: s.accountLabel }] : [],
    group: 'Marketplace',
    method: 'store',
    fields: s.fields || [],
    help: null,
  }))
}

export default function StorePanel({ stores, onChanged, refreshing, onRefresh }) {
  const channels = storesAsChannels(stores)
  const connected = channels.filter((c) => c.status === 'connected')
  const [busy, setBusy] = useState({})
  const [confirm, setConfirm] = useState(null)

  const runDisconnect = async () => {
    const channel = confirm
    if (!channel) return
    setBusy((b) => ({ ...b, [channel.id]: 'disconnect' }))
    try {
      await removeStoreCredentials(channel.id)
      showToast(`${channel.label} is disconnected.`)
      setConfirm(null)
      await onChanged?.()
    } catch (err) {
      showToast(err.message || 'Could not disconnect', 'error')
    } finally {
      setBusy((b) => ({ ...b, [channel.id]: null }))
    }
  }

  return (
    <section aria-labelledby="mkt-stores-title" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="mkt-stores-title" className={`${HEADING} text-base`}>
            Store connections
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[#3a2424]">
            Connect with a click. Status refreshes live while this page is open. Same credentials as{' '}
            <Link to="/connect" className={`font-semibold text-[#6d0808] underline-offset-2 hover:underline ${FOCUS_RING}`}>
              Connect
            </Link>
            .
          </p>
        </div>
        <button type="button" className={PILL_SECONDARY} onClick={onRefresh} disabled={refreshing}>
          {refreshing ? 'Checking…' : 'Check status'}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className={`${CARD} px-3.5 py-2.5`}>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#3a2424]">Connected</p>
          <p className={`${HEADING} mt-0.5 text-xl`}>
            {connected.length} of {channels.length}
          </p>
        </div>
        <div className={`${CARD} px-3.5 py-2.5 sm:col-span-3`}>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#3a2424]">Live accounts</p>
          {connected.length ? (
            <ul className="mt-1.5 flex flex-wrap gap-2">
              {connected.map((c) => (
                <li
                  key={c.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#6d0808]/20 bg-[#6d0808]/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-[#6d0808]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#6d0808]" aria-hidden />
                  {c.label}
                  {c.accounts[0]?.displayName ? ` · ${c.accounts[0].displayName}` : ''}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-[12.5px] text-[#3a2424]">No stores connected yet. Use + Connect on a card below.</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2 2xl:grid-cols-4">
        {channels.map((channel) => (
          <IntegrationCard
            key={channel.id}
            channel={channel}
            busy={busy[channel.id]}
            canAddAnother={false}
            onConnect={() => {}}
            onDisconnect={setConfirm}
            onChanged={onChanged}
          />
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={runDisconnect}
        title={confirm ? `Disconnect ${confirm.label}?` : 'Disconnect?'}
        message="This removes the saved store credentials. Marketplace sync to this store will stop until you connect it again."
        confirmLabel="Disconnect"
        destructive
      />
    </section>
  )
}

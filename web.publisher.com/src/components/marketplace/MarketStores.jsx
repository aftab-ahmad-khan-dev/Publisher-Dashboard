import { Link } from 'react-router-dom'
import PlatformIcon from '../PlatformIcon'
import { SectionTitle, StatusPill } from '../PageShell'
import { storeLabel } from './marketplaceUi'

/** Select-stores checklist (Bulk Upload “Select platforms” pattern). */
export default function MarketStores({ stores, selected, onToggle, onSelectAll }) {
  const list = stores || []
  const allOn = list.length > 0 && list.every((s) => selected.has(s.id))

  return (
    <div className="bulk-platforms-card">
      <SectionTitle
        title="Select stores"
        description="Push catalog items to connected shops"
        action={
          list.length ? (
            <label className="flex cursor-pointer items-center gap-2 text-[11px] font-semibold text-[#2D0000]">
              <input
                type="checkbox"
                className="accent-[#6d0808]"
                checked={allOn}
                onChange={onSelectAll}
              />
              Select all
            </label>
          ) : null
        }
      />
      {!list.length ? (
        <p className="mt-3 text-xs text-[#3a2424]">
          No stores yet.{' '}
          <Link to="/connect" className="font-semibold text-[#6d0808] underline-offset-2 hover:underline">
            Connect a shop
          </Link>
        </p>
      ) : (
        <ul className="mt-3 space-y-1.5">
          {list.map((store) => {
            const on = selected.has(store.id)
            const connected = Boolean(store.connected || store.status === 'connected')
            return (
              <li key={store.id}>
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#2D0000]/8 bg-white px-2 py-1.5">
                  <input
                    type="checkbox"
                    className="accent-[#6d0808]"
                    checked={on}
                    disabled={!connected}
                    onChange={() => onToggle(store.id)}
                  />
                  <PlatformIcon platform={store.id} size="xs" />
                  <span className="min-w-0 flex-1 truncate text-xs font-semibold text-[#2D0000]">
                    {storeLabel(store.id)}
                  </span>
                  <StatusPill tone={connected ? 'success' : 'muted'} className="!py-0 !text-[9px]">
                    {connected ? 'Connected' : 'Not connected'}
                  </StatusPill>
                </label>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

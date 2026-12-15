import { Link } from 'react-router-dom'
import { ContentCard, SectionTitle, StatusPill } from '../PageShell'
import { formatMoney, storeLabel } from './marketplaceUi'

/** Right workspace column: drift / sync activity queue. */
export default function MarketActivity({ drift, products, selectedStores, onSyncProduct, syncing }) {
  const byId = Object.fromEntries((products || []).map((p) => [p.id, p]))
  const items = (drift || []).slice(0, 8)

  return (
    <ContentCard className="!p-4">
      <SectionTitle
        title="Sync queue"
        description={items.length ? `${items.length} need attention` : 'All listings look current'}
        action={
          <Link to="/connect" className="text-[11px] font-semibold text-[#6d0808] underline-offset-2 hover:underline">
            Connect
          </Link>
        }
      />
      {!items.length ? (
        <p className="mt-3 text-xs text-[#3a2424]">
          When a store listing falls behind your catalog, it shows up here.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.map((row) => {
            const product = byId[row.productId] || byId[row.id]
            const title = product?.title || row.title || 'Product'
            const storeId = row.store || row.storeId
            const canSync =
              product && storeId && (selectedStores.size === 0 || selectedStores.has(storeId))
            return (
              <li
                key={`${row.productId || row.id}-${storeId || 'x'}`}
                className="rounded-lg border border-[#2D0000]/8 bg-white px-2.5 py-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#2D0000]">{title}</p>
                    <p className="mt-0.5 text-[10.5px] text-[#3a2424]">
                      {storeId ? storeLabel(storeId) : 'Store'}
                      {product?.price != null ? ` · ${formatMoney(product.price, product.currency)}` : ''}
                    </p>
                  </div>
                  <StatusPill tone="warn" className="!py-0 !text-[9px]">
                    Out of date
                  </StatusPill>
                </div>
                {canSync ? (
                  <button
                    type="button"
                    className="mt-2 text-[11px] font-bold text-[#6d0808] underline-offset-2 hover:underline disabled:opacity-50"
                    disabled={syncing === product.id}
                    onClick={() => onSyncProduct(product, storeId)}
                  >
                    {syncing === product.id ? 'Syncing…' : 'Re-sync now'}
                  </button>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
    </ContentCard>
  )
}

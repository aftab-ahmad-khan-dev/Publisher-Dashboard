import { CARD, HEADING, PILL_PRIMARY, PILL_SECONDARY, StatusChip, listingChip, formatMoney, storeLabel } from './marketplaceUi'

export default function ProductCard({ product, stores, onEdit, onDelete, onSync, syncing }) {
  const byStore = Object.fromEntries((product.listings || []).map((l) => [l.store, l]))

  return (
    <article className={`${CARD} p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className={`${HEADING} text-[15px] leading-snug`}>{product.title}</h3>
          <p className="mt-1 text-sm text-[#3a2424]">
            {formatMoney(product.price, product.currency)}
            <span className="mx-1.5 text-[#c5c0b4]">·</span>
            <span className="capitalize">{product.status}</span>
            {product.sku ? (
              <>
                <span className="mx-1.5 text-[#c5c0b4]">·</span>
                <span className="font-mono text-[12px]">SKU {product.sku}</span>
              </>
            ) : null}
            {product.quantity != null ? (
              <>
                <span className="mx-1.5 text-[#c5c0b4]">·</span>
                <span>Qty {product.quantity}</span>
              </>
            ) : null}
          </p>
          {product.weightGrams > 0 || product.lengthCm > 0 || product.widthCm > 0 || product.heightCm > 0 ? (
            <p className="mt-1 text-[11px] font-semibold text-[#3a2424]">
              {product.weightGrams > 0 ? `${product.weightGrams} g` : null}
              {product.weightGrams > 0 && (product.lengthCm || product.widthCm || product.heightCm) ? ' · ' : null}
              {product.lengthCm || product.widthCm || product.heightCm
                ? `${product.lengthCm || 0} × ${product.widthCm || 0} × ${product.heightCm || 0} cm`
                : null}
            </p>
          ) : null}
          {product.description ? (
            <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-[#3a2424]">{product.description}</p>
          ) : null}
          {product.tags?.length ? (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {product.tags.map((t) => (
                <li key={t} className="rounded-full border border-[#757D6F]/25 bg-[#eeead7]/60 px-2 py-0.5 text-[11px] text-[#3a2424]">
                  {t}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button type="button" className={PILL_SECONDARY} onClick={() => onEdit(product)}>
            Edit
          </button>
          <button type="button" className={PILL_SECONDARY} onClick={() => onDelete(product)}>
            Delete
          </button>
        </div>
      </div>

      <div className="mt-4 border-t border-[#757D6F]/15 pt-4">
        <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#3a2424]">Store sync</p>
        <ul className="mt-2 space-y-2">
          {(stores || []).map((store) => {
            const listing = byStore[store.id]
            const chip = listing ? listingChip(listing) : null
            return (
              <li key={store.id} className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-[#2D0000]">{storeLabel(store.id)}</span>
                  {chip ? <StatusChip status={chip.status}>{chip.label}</StatusChip> : null}
                  {listing?.lastError ? (
                    <span className="text-[12px] text-[#6d0808]">{listing.lastError}</span>
                  ) : null}
                </div>
                <button
                  type="button"
                  className={PILL_PRIMARY}
                  disabled={syncing === product.id || !store.connected}
                  title={!store.connected ? `Connect ${storeLabel(store.id)} in Stores first` : `Push this product to ${storeLabel(store.id)}`}
                  onClick={() => onSync(product, store.id)}
                >
                  {syncing === product.id ? 'Syncing…' : listing?.externalId ? 'Re-sync' : 'Sync'}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </article>
  )
}

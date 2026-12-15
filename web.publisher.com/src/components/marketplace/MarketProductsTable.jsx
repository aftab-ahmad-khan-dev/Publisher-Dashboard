import { PlatformIconGroup } from '../PlatformIcon'
import { ContentCard, SectionTitle, StatusPill } from '../PageShell'
import { formatMoney, listingChip } from './marketplaceUi'

function productStores(product) {
  return [...new Set((product.listings || []).map((l) => l.store).filter(Boolean))]
}

function productStatus(product, driftIds) {
  if (driftIds.has(product.id)) return { tone: 'warn', label: 'Needs sync' }
  const listings = product.listings || []
  if (!listings.length) return { tone: 'muted', label: product.status || 'Draft' }
  if (listings.some((l) => l.status === 'error')) return { tone: 'danger', label: 'Error' }
  if (listings.every((l) => l.status === 'synced' && !l.outOfDate)) {
    return { tone: 'success', label: 'Synced' }
  }
  const chip = listingChip(listings[0])
  return { tone: chip?.status === 'synced' ? 'success' : 'muted', label: chip?.label || 'Pending' }
}

/** Catalog table (Bulk Upload files table pattern). */
export default function MarketProductsTable({
  products,
  drift,
  selectedStores,
  syncing,
  onEdit,
  onDelete,
  onSyncSelected,
}) {
  const driftIds = new Set(
    (drift || []).map((d) => d.productId || d.id).filter(Boolean),
  )
  const rows = products || []

  return (
    <ContentCard className="overflow-hidden">
      <SectionTitle
        title="Products"
        description={
          rows.length
            ? `${rows.length} in catalog${selectedStores.size ? ` · sync targets: ${selectedStores.size}` : ''}`
            : 'Create a product to get started'
        }
      />
      {!rows.length ? (
        <p className="mt-3 text-sm text-[#3a2424]">No products yet. Use New product above, then sync to stores.</p>
      ) : (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-xs">
            <thead>
              <tr className="border-b border-[#2D0000]/10 text-[10px] font-bold uppercase tracking-wide text-[#3a2424]">
                <th className="px-2 py-2 font-bold">Product</th>
                <th className="px-2 py-2 font-bold">Price</th>
                <th className="px-2 py-2 font-bold">Stores</th>
                <th className="px-2 py-2 font-bold">Status</th>
                <th className="px-2 py-2 font-bold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((product) => {
                const status = productStatus(product, driftIds)
                const stores = productStores(product)
                return (
                  <tr key={product.id} className="border-b border-[#2D0000]/6 last:border-0">
                    <td className="max-w-[16rem] truncate px-2 py-2.5 font-semibold text-[#2D0000]">
                      {product.title}
                    </td>
                    <td className="px-2 py-2.5 tabular-nums text-[#3a2424]">
                      {formatMoney(product.price, product.currency)}
                    </td>
                    <td className="px-2 py-2.5">
                      {stores.length ? (
                        <PlatformIconGroup platforms={stores} size="xs" maxVisible={4} />
                      ) : (
                        <span className="text-[#3a2424]">-</span>
                      )}
                    </td>
                    <td className="px-2 py-2.5">
                      <StatusPill tone={status.tone}>{status.label}</StatusPill>
                    </td>
                    <td className="px-2 py-2.5">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="font-bold text-[#6d0808] underline-offset-2 hover:underline"
                          onClick={() => onEdit(product)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="font-bold text-[#6d0808] underline-offset-2 hover:underline disabled:opacity-50"
                          disabled={syncing === product.id || selectedStores.size === 0}
                          title={
                            selectedStores.size === 0
                              ? 'Select at least one connected store'
                              : 'Sync to selected stores'
                          }
                          onClick={() => onSyncSelected(product)}
                        >
                          {syncing === product.id ? 'Syncing…' : 'Sync'}
                        </button>
                        <button
                          type="button"
                          className="font-bold text-[#3a2424] underline-offset-2 hover:underline"
                          onClick={() => onDelete(product)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </ContentCard>
  )
}

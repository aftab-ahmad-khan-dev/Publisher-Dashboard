import { CARD, HEADING, PILL_PRIMARY, PILL_SECONDARY } from './marketplaceUi'
import ProductForm from './ProductForm'

/** Left workspace column: empty create CTA or the product form. */
export default function MarketCreatePanel({
  formOpen,
  editing,
  saving,
  onOpen,
  onSave,
  onCancel,
}) {
  if (formOpen) {
    return (
      <ProductForm product={editing} saving={saving} onSave={onSave} onCancel={onCancel} />
    )
  }

  return (
    <div
      className={`${CARD} flex min-h-[14rem] flex-col items-center justify-center gap-3 border-dashed border-[#6d0808]/35 bg-[linear-gradient(180deg,rgba(109,8,8,0.04)_0%,#ffffff_55%)] p-6 text-center`}
    >
      <p className={`${HEADING} text-base`}>Add a product</p>
      <p className="max-w-xs text-[12.5px] text-[#3a2424]">
        Create once in your catalog, then sync to the stores you select.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button type="button" className={PILL_PRIMARY} onClick={onOpen}>
          New product
        </button>
        <button type="button" className={PILL_SECONDARY} onClick={onOpen}>
          Choose details
        </button>
      </div>
      <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#3a2424]">
        Title · price · tags · status
      </p>
    </div>
  )
}

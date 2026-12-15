import { useState } from 'react'
import { CARD, HEADING, INPUT, LABEL, PILL_PRIMARY, PILL_SECONDARY, FOCUS_RING } from './marketplaceUi'

const empty = {
  title: '',
  description: '',
  price: '',
  currency: 'USD',
  tags: '',
  status: 'draft',
  sku: '',
  quantity: '1',
  weightGrams: '',
  lengthCm: '',
  widthCm: '',
  heightCm: '',
}

function toForm(product) {
  if (!product) return { ...empty }
  return {
    title: product.title || '',
    description: product.description || '',
    price: product.price != null ? String(product.price) : '',
    currency: product.currency || 'USD',
    tags: (product.tags || []).join(', '),
    status: product.status || 'draft',
    sku: product.sku || '',
    quantity: product.quantity != null ? String(product.quantity) : '1',
    weightGrams: product.weightGrams ? String(product.weightGrams) : '',
    lengthCm: product.lengthCm ? String(product.lengthCm) : '',
    widthCm: product.widthCm ? String(product.widthCm) : '',
    heightCm: product.heightCm ? String(product.heightCm) : '',
  }
}

function numOrZero(v) {
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 ? n : 0
}

export default function ProductForm({ product, onSave, onCancel, saving }) {
  const [form, setForm] = useState(() => toForm(product))
  const editing = Boolean(product?.id)

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    const tags = form.tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
    onSave({
      title: form.title.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      currency: form.currency.trim().toUpperCase() || 'USD',
      tags,
      status: form.status,
      sku: form.sku.trim(),
      quantity: Math.max(0, Math.floor(numOrZero(form.quantity) || 0)),
      weightGrams: numOrZero(form.weightGrams),
      lengthCm: numOrZero(form.lengthCm),
      widthCm: numOrZero(form.widthCm),
      heightCm: numOrZero(form.heightCm),
    })
  }

  return (
    <form onSubmit={submit} className={`${CARD} space-y-4 p-5`} aria-labelledby="mkt-form-title">
      <div>
        <h2 id="mkt-form-title" className={`${HEADING} text-base`}>
          {editing ? 'Edit product' : 'New product'}
        </h2>
        <p className="mt-0.5 text-[11px] font-semibold text-[#3a2424]">
          SKU, stock and package size sync to Shopify, WooCommerce and eBay when set.
        </p>
      </div>

      <div>
        <label htmlFor="mkt-title" className={LABEL}>
          Title
        </label>
        <input id="mkt-title" className={INPUT} value={form.title} onChange={set('title')} required maxLength={140} />
      </div>

      <div>
        <label htmlFor="mkt-desc" className={LABEL}>
          Description
        </label>
        <textarea
          id="mkt-desc"
          className={`${INPUT} min-h-[88px]`}
          value={form.description}
          onChange={set('description')}
          maxLength={5000}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="mkt-price" className={LABEL}>
            Price
          </label>
          <input
            id="mkt-price"
            type="number"
            min="0"
            step="0.01"
            className={INPUT}
            value={form.price}
            onChange={set('price')}
            required
          />
        </div>
        <div>
          <label htmlFor="mkt-currency" className={LABEL}>
            Currency
          </label>
          <input
            id="mkt-currency"
            className={INPUT}
            value={form.currency}
            onChange={set('currency')}
            maxLength={3}
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="mkt-sku" className={LABEL}>
            SKU
          </label>
          <input
            id="mkt-sku"
            className={INPUT}
            value={form.sku}
            onChange={set('sku')}
            maxLength={100}
            placeholder="SKU-001"
          />
        </div>
        <div>
          <label htmlFor="mkt-qty" className={LABEL}>
            Quantity
          </label>
          <input
            id="mkt-qty"
            type="number"
            min="0"
            step="1"
            className={INPUT}
            value={form.quantity}
            onChange={set('quantity')}
            required
          />
        </div>
      </div>

      <fieldset className="space-y-3 rounded-md border border-[#757D6F]/20 bg-[#eeead7]/25 p-3">
        <legend className="px-1 text-[10px] font-bold uppercase tracking-wide text-[#3a2424]">
          Package (optional)
        </legend>
        <div>
          <label htmlFor="mkt-weight" className={LABEL}>
            Weight (grams)
          </label>
          <input
            id="mkt-weight"
            type="number"
            min="0"
            step="1"
            className={INPUT}
            value={form.weightGrams}
            onChange={set('weightGrams')}
            placeholder="e.g. 250"
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label htmlFor="mkt-length" className={LABEL}>
              Length (cm)
            </label>
            <input
              id="mkt-length"
              type="number"
              min="0"
              step="0.1"
              className={INPUT}
              value={form.lengthCm}
              onChange={set('lengthCm')}
            />
          </div>
          <div>
            <label htmlFor="mkt-width" className={LABEL}>
              Width (cm)
            </label>
            <input
              id="mkt-width"
              type="number"
              min="0"
              step="0.1"
              className={INPUT}
              value={form.widthCm}
              onChange={set('widthCm')}
            />
          </div>
          <div>
            <label htmlFor="mkt-height" className={LABEL}>
              Height (cm)
            </label>
            <input
              id="mkt-height"
              type="number"
              min="0"
              step="0.1"
              className={INPUT}
              value={form.heightCm}
              onChange={set('heightCm')}
            />
          </div>
        </div>
      </fieldset>

      <div>
        <label htmlFor="mkt-tags" className={LABEL}>
          Tags (comma separated)
        </label>
        <input id="mkt-tags" className={INPUT} value={form.tags} onChange={set('tags')} placeholder="leather, handmade" />
      </div>

      <div>
        <label htmlFor="mkt-status" className={LABEL}>
          Status
        </label>
        <select id="mkt-status" className={INPUT} value={form.status} onChange={set('status')}>
          <option value="draft">Draft</option>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        <button type="submit" className={PILL_PRIMARY} disabled={saving}>
          {saving ? 'Saving…' : editing ? 'Save changes' : 'Create product'}
        </button>
        <button type="button" className={PILL_SECONDARY} onClick={onCancel} disabled={saving}>
          Cancel
        </button>
      </div>
      <p className={`sr-only ${FOCUS_RING}`}>Marketplace product form</p>
    </form>
  )
}

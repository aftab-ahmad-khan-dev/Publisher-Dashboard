import { useState } from 'react'
import { CARD, HEADING, INPUT, LABEL, PILL_PRIMARY, PILL_SECONDARY, FOCUS_RING } from './marketplaceUi'

const empty = {
  title: '',
  description: '',
  price: '',
  currency: 'USD',
  tags: '',
  status: 'draft',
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
  }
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
    })
  }

  return (
    <form onSubmit={submit} className={`${CARD} space-y-4 p-5`} aria-labelledby="mkt-form-title">
      <h2 id="mkt-form-title" className={`${HEADING} text-base`}>
        {editing ? 'Edit product' : 'New product'}
      </h2>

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

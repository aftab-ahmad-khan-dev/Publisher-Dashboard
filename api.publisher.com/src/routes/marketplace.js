/**
 * Marketplace catalog routes (/api/marketplace/*).
 * Workspace-scoped products and store sync. Gated on compose like the AI studio.
 */
import { Router } from 'express'
import { requirePlanFeature } from '../middleware/planGate.js'
import { catalogStore } from '../stores/catalogStore.js'
import { parseProductInput, mapProduct, productHash } from '../stores/products.js'
import { listStores, getAdapter, syncProductToStore, STORE_IDS } from '../stores/index.js'
import { parseCredentialBody } from '../stores/credentialFields.js'
import { StoreError } from '../stores/errors.js'
import { logger } from '../lib/logger.js'

const router = Router()
const gate = requirePlanFeature('compose')

function sendError(res, err) {
  if (err instanceof StoreError) {
    return res.status(err.status).json({ ok: false, code: err.code, error: err.message })
  }
  logger.error('Marketplace route failed', { error: err?.message })
  return res.status(500).json({ ok: false, code: 'SERVER_ERROR', error: 'Something went wrong. Try again.' })
}

const bad = (res, status, code, error) => res.status(status).json({ ok: false, code, error })

async function productWithListings(workspaceId, product) {
  const listings = await catalogStore().listListings(workspaceId, { productId: product._id })
  return mapProduct(product, listings)
}

router.get('/marketplace/stores', gate, async (req, res) => {
  try {
    const stores = await listStores(req.workspaceId)
    res.json({ ok: true, stores })
  } catch (err) {
    sendError(res, err)
  }
})

router.put('/marketplace/stores/:store/credentials', gate, async (req, res) => {
  try {
    const store = String(req.params.store || '')
    const adapter = getAdapter(store)
    if (!adapter) return bad(res, 404, 'NOT_FOUND', 'Unknown store.')
    const parsed = parseCredentialBody(store, req.body || {})
    if (!parsed.ok) return bad(res, 400, 'VALIDATION', parsed.error)
    const saved = await catalogStore().saveCredential(req.workspaceId, store, parsed.value)
    res.json({ ok: true, store, connected: true, accountId: saved.accountId, accountLabel: saved.accountLabel })
  } catch (err) {
    sendError(res, err)
  }
})

router.delete('/marketplace/stores/:store/credentials', gate, async (req, res) => {
  try {
    const store = String(req.params.store || '')
    if (!getAdapter(store)) return bad(res, 404, 'NOT_FOUND', 'Unknown store.')
    const removed = await catalogStore().removeCredential(req.workspaceId, store)
    res.json({ ok: true, store, removed })
  } catch (err) {
    sendError(res, err)
  }
})

router.get('/marketplace/products', gate, async (req, res) => {
  try {
    const products = await catalogStore().listProducts(req.workspaceId)
    const listings = await catalogStore().listListings(req.workspaceId)
    const byProduct = new Map()
    for (const l of listings) {
      const key = String(l.productId)
      if (!byProduct.has(key)) byProduct.set(key, [])
      byProduct.get(key).push(l)
    }
    res.json({
      ok: true,
      products: products.map((p) => mapProduct(p, byProduct.get(String(p._id)) || [])),
    })
  } catch (err) {
    sendError(res, err)
  }
})

router.post('/marketplace/products', gate, async (req, res) => {
  try {
    const parsed = parseProductInput(req.body || {})
    if (!parsed.ok) return bad(res, 400, parsed.code, parsed.error)
    const product = await catalogStore().createProduct(req.workspaceId, parsed.value)
    res.status(201).json({ ok: true, product: await productWithListings(req.workspaceId, product) })
  } catch (err) {
    sendError(res, err)
  }
})

router.get('/marketplace/products/:id', gate, async (req, res) => {
  try {
    const product = await catalogStore().getProduct(req.workspaceId, req.params.id)
    if (!product) return bad(res, 404, 'NOT_FOUND', 'Product not found.')
    res.json({ ok: true, product: await productWithListings(req.workspaceId, product) })
  } catch (err) {
    sendError(res, err)
  }
})

router.patch('/marketplace/products/:id', gate, async (req, res) => {
  try {
    const parsed = parseProductInput(req.body || {}, { partial: true })
    if (!parsed.ok) return bad(res, 400, parsed.code, parsed.error)
    const product = await catalogStore().updateProduct(req.workspaceId, req.params.id, parsed.value)
    if (!product) return bad(res, 404, 'NOT_FOUND', 'Product not found.')
    res.json({ ok: true, product: await productWithListings(req.workspaceId, product) })
  } catch (err) {
    sendError(res, err)
  }
})

router.delete('/marketplace/products/:id', gate, async (req, res) => {
  try {
    const out = await catalogStore().deleteProduct(req.workspaceId, req.params.id)
    if (!out.deleted) return bad(res, 404, 'NOT_FOUND', 'Product not found.')
    res.json({ ok: true, deleted: true, listingsRemoved: out.listings })
  } catch (err) {
    sendError(res, err)
  }
})

router.post('/marketplace/products/:id/sync', gate, async (req, res) => {
  try {
    const product = await catalogStore().getProduct(req.workspaceId, req.params.id)
    if (!product) return bad(res, 404, 'NOT_FOUND', 'Product not found.')

    let stores = req.body?.stores
    if (!Array.isArray(stores) || !stores.length) {
      return bad(res, 400, 'VALIDATION', 'Choose at least one store to sync.')
    }
    stores = [...new Set(stores.map(String))]
    for (const s of stores) {
      if (!STORE_IDS.includes(s)) return bad(res, 400, 'VALIDATION', `Unknown store: ${s}`)
    }

    const results = []
    for (const store of stores) {
      results.push(await syncProductToStore(req.workspaceId, product, store))
    }

    const refreshed = await productWithListings(req.workspaceId, product)
    const failed = results.filter((r) => !r.ok)
    res.status(failed.length && failed.length === results.length ? failed[0].status || 502 : 200).json({
      ok: failed.length === 0,
      product: refreshed,
      results: results.map((r) => ({
        store: r.store,
        ok: r.ok,
        code: r.code || undefined,
        error: r.error || undefined,
      })),
    })
  } catch (err) {
    sendError(res, err)
  }
})

router.get('/marketplace/drift', gate, async (req, res) => {
  try {
    const products = await catalogStore().listProducts(req.workspaceId)
    const listings = await catalogStore().listListings(req.workspaceId)
    const productMap = new Map(products.map((p) => [String(p._id), p]))
    const items = []

    for (const listing of listings) {
      const product = productMap.get(String(listing.productId))
      if (!product) continue

      const localOutOfDate = Boolean(
        listing.status === 'synced' && listing.contentHash && listing.contentHash !== productHash(product),
      )

      let remote = null
      const adapter = getAdapter(listing.store)
      if (adapter && !adapter.comingSoon && listing.externalId && listing.status === 'synced') {
        try {
          remote = await adapter.detectDrift(req.workspaceId, listing)
        } catch {
          remote = { drifted: false, fields: [], error: 'Could not check the live listing.' }
        }
      }

      if (localOutOfDate || remote?.drifted) {
        items.push({
          productId: String(product._id),
          title: product.title,
          store: listing.store,
          localOutOfDate,
          remoteDrifted: Boolean(remote?.drifted),
          remoteFields: remote?.fields || [],
        })
      }
    }

    res.json({ ok: true, items })
  } catch (err) {
    sendError(res, err)
  }
})

export default router

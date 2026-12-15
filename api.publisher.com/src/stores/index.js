/**
 * Marketplace store registry and sync helpers.
 * Live adapters: Whop, Etsy, Gumroad, eBay, Shopify, WooCommerce.
 */
import { createWhopAdapter } from './whop.js'
import { createEtsyAdapter } from './etsy.js'
import { createGumroadAdapter } from './gumroad.js'
import { createEbayAdapter } from './ebay.js'
import { createShopifyAdapter } from './shopify.js'
import { createWooCommerceAdapter } from './woocommerce.js'
import { StoreError } from './errors.js'
import { catalogStore } from './catalogStore.js'
import { productHash } from './products.js'
import { credentialFieldsFor } from './credentialFields.js'

const REGISTRY = {
  whop: createWhopAdapter(),
  etsy: createEtsyAdapter(),
  gumroad: createGumroadAdapter(),
  ebay: createEbayAdapter(),
  shopify: createShopifyAdapter(),
  woocommerce: createWooCommerceAdapter(),
}

export const STORE_IDS = Object.keys(REGISTRY)

export function getAdapter(store) {
  return REGISTRY[store] || null
}

export async function listStores(workspaceId) {
  const out = []
  for (const id of STORE_IDS) {
    const adapter = REGISTRY[id]
    let status = { connected: false, accountLabel: '', accountId: '' }
    try {
      status = await adapter.connectStatus(workspaceId)
    } catch {
      /* status display must not fail the list */
    }
    out.push({
      id,
      label: adapter.label,
      comingSoon: false,
      connected: Boolean(status.connected),
      accountLabel: status.accountLabel || '',
      accountId: status.accountId || '',
      connectedAt: status.connectedAt || null,
      fields: credentialFieldsFor(id)?.map((f) => ({
        key: f.key,
        label: f.label,
        secret: Boolean(f.secret),
        required: Boolean(f.required),
        placeholder: f.placeholder || '',
      })),
    })
  }
  return out
}

/**
 * Sync one product to one store. Takes the listing lock, creates or updates,
 * then writes the result. Returns the mapped finish payload for the route.
 */
export async function syncProductToStore(workspaceId, product, store) {
  const adapter = getAdapter(store)
  if (!adapter) throw new StoreError('VALIDATION', `Unknown store: ${store}`, { status: 400 })

  const storeDb = catalogStore()
  const locked = await storeDb.lockListing(workspaceId, product._id, store)
  if (!locked) {
    throw new StoreError('VALIDATION', `A sync to ${adapter.label} is already running. Wait a moment.`, {
      status: 409,
    })
  }

  try {
    const hasId = Boolean(locked.externalId)
    const result = hasId
      ? await adapter.updateListing(workspaceId, product, locked)
      : await adapter.createListing(workspaceId, product)

    const finished = await storeDb.finishListing(workspaceId, product._id, store, {
      status: 'synced',
      externalId: result.externalId,
      lastSyncedAt: new Date(),
      lastError: '',
      lastErrorCode: '',
      contentHash: productHash(product),
      syncedFields: result.syncedFields || null,
      metadata: result.metadata || {},
    })
    return { store, ok: true, listing: finished }
  } catch (err) {
    const code = err instanceof StoreError ? err.code : 'STORE_API'
    const message =
      err instanceof StoreError ? err.message : `${adapter.label} sync failed. Try again in a moment.`
    const finished = await storeDb.finishListing(workspaceId, product._id, store, {
      status: 'error',
      lastError: message,
      lastErrorCode: code,
    })
    return {
      store,
      ok: false,
      code,
      error: message,
      status: err instanceof StoreError ? err.status : 502,
      listing: finished,
    }
  }
}

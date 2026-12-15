import { getApiBaseUrl } from './apiBaseUrl.js'
import { isPlatformAdmin } from './admin.js'

const API_BASE = getApiBaseUrl()

export const STORE_LABELS = {
  whop: 'Whop',
  etsy: 'Etsy',
  gumroad: 'Gumroad',
  ebay: 'eBay',
  shopify: 'Shopify',
  woocommerce: 'WooCommerce',
}

async function getClerkToken() {
  try {
    if (typeof window !== 'undefined' && window.Clerk?.session) return await window.Clerk.session.getToken()
  } catch {
    /* not signed in yet */
  }
  return null
}

function identityHeaders() {
  try {
    const email = window.Clerk?.user?.primaryEmailAddress?.emailAddress
    if (!email) return {}
    return isPlatformAdmin(email) ? { 'X-User-Email': email, 'X-Admin-Email': email } : { 'X-User-Email': email }
  } catch {
    return {}
  }
}

async function mktFetch(path, { method = 'GET', body } = {}) {
  if (!API_BASE) {
    const err = new Error('The app is not connected to its server yet.')
    err.code = 'NO_BACKEND'
    throw err
  }
  const token = await getClerkToken()
  let res
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...identityHeaders(),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    const err = new Error('We could not reach the server. Check your connection and try again.')
    err.code = 'NETWORK'
    throw err
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok || data.ok === false) {
    const detail = typeof data.error === 'string' && data.error.trim() ? data.error : ''
    const err = new Error(detail || `Request failed (${res.status})`)
    err.status = res.status
    err.code = data.code || ''
    err.results = data.results
    err.product = data.product
    throw err
  }
  return data
}

export function fetchMarketplaceStores() {
  return mktFetch('/marketplace/stores')
}

export function fetchMarketplaceProducts() {
  return mktFetch('/marketplace/products')
}

export function createMarketplaceProduct(body) {
  return mktFetch('/marketplace/products', { method: 'POST', body })
}

export function updateMarketplaceProduct(id, body) {
  return mktFetch(`/marketplace/products/${encodeURIComponent(id)}`, { method: 'PATCH', body })
}

export function deleteMarketplaceProduct(id) {
  return mktFetch(`/marketplace/products/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export function syncMarketplaceProduct(id, stores) {
  return mktFetch(`/marketplace/products/${encodeURIComponent(id)}/sync`, {
    method: 'POST',
    body: { stores },
  })
}

export function fetchMarketplaceDrift() {
  return mktFetch('/marketplace/drift')
}

export function saveStoreCredentials(store, fields) {
  return mktFetch(`/marketplace/stores/${encodeURIComponent(store)}/credentials`, {
    method: 'PUT',
    body: fields,
  })
}

export function removeStoreCredentials(store) {
  return mktFetch(`/marketplace/stores/${encodeURIComponent(store)}/credentials`, { method: 'DELETE' })
}

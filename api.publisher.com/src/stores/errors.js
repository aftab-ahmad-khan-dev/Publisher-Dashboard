/**
 * Error a store adapter raises for the route layer. `message` is shown to customers,
 * so keep it plain and never put a key, token or raw store response in it.
 *
 * Codes: NOT_IMPLEMENTED (store is coming soon), NOT_CONNECTED (no key saved),
 * STORE_AUTH (key rejected), VALIDATION (product does not fit this store),
 * NOT_FOUND (listing gone on the store), STORE_API (store failed or unreachable).
 */
export class StoreError extends Error {
  constructor(code, message, { status = 400, ...extra } = {}) {
    super(message)
    this.name = 'StoreError'
    this.code = code
    this.status = status
    this.extra = extra
  }
}

export function notImplemented(label) {
  return new StoreError('NOT_IMPLEMENTED', `${label} sync is coming soon. It is not available yet.`, {
    status: 501,
  })
}

export function notConnected(label) {
  return new StoreError('NOT_CONNECTED', `Connect ${label} first by saving its API key.`, { status: 409 })
}

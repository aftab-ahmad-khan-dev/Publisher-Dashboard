/**
 * Shared HTTP helper for marketplace store adapters.
 * Never puts secrets or raw vendor bodies into customer-facing StoreError messages.
 */
import { StoreError } from './errors.js'

export async function parseJson(res) {
  try {
    return await res.json()
  } catch {
    return null
  }
}

export function truncate(text, max) {
  if (!text) return ''
  return text.length <= max ? text : text.slice(0, max)
}

/**
 * @param {object} opts
 * @param {typeof fetch} opts.http
 * @param {string} opts.url
 * @param {string} opts.method
 * @param {Record<string,string>} opts.headers
 * @param {unknown} [opts.body]
 * @param {string} opts.label store label for errors
 * @param {'json'|'form'} [opts.bodyMode='json']
 */
export async function storeRequest({ http, url, method, headers, body, label, bodyMode = 'json' }) {
  let payload
  if (body != null) {
    if (bodyMode === 'form') {
      const params = new URLSearchParams()
      for (const [k, v] of Object.entries(body)) {
        if (v === undefined || v === null) continue
        if (Array.isArray(v)) {
          for (const item of v) params.append(`${k}[]`, String(item))
        } else {
          params.set(k, String(v))
        }
      }
      payload = params.toString()
    } else {
      payload = JSON.stringify(body)
    }
  }

  const res = await http(url, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body != null
        ? { 'Content-Type': bodyMode === 'form' ? 'application/x-www-form-urlencoded' : 'application/json' }
        : {}),
      ...headers,
    },
    body: payload,
  })

  const data = await parseJson(res)

  if (res.status === 401 || res.status === 403) {
    throw new StoreError('STORE_AUTH', `${label} rejected these credentials. Save new ones and try again.`, {
      status: 401,
    })
  }
  if (res.status === 404) {
    throw new StoreError('NOT_FOUND', `That ${label} listing was not found. It may have been deleted on ${label}.`, {
      status: 404,
    })
  }
  if (!res.ok) {
    throw new StoreError('STORE_API', `${label} could not complete this request. Try again in a moment.`, {
      status: 502,
      httpStatus: res.status,
    })
  }
  return data
}

/** Price in major units -> integer cents (or smallest currency unit). */
export function toCents(price) {
  return Math.round(Number(price) * 100)
}

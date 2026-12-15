import { getApiBaseUrl } from './apiBaseUrl.js'
import { isPlatformAdmin } from './admin.js'

const API_BASE = getApiBaseUrl()

/** Channels offered when the workspace has none connected yet. */
export const DEFAULT_AI_CHANNELS = [
  'linkedin',
  'x',
  'facebook',
  'instagram',
  'threads',
  'youtube',
  'pinterest',
  'reddit',
  'tiktok',
]

export const CHANNEL_LABELS = {
  linkedin: 'LinkedIn',
  x: 'X',
  facebook: 'Facebook',
  instagram: 'Instagram',
  threads: 'Threads',
  youtube: 'YouTube',
  pinterest: 'Pinterest',
  reddit: 'Reddit',
  tiktok: 'TikTok',
}

/** Character limits per channel; must match AI_CHANNEL_LIMITS on the server. */
export const CHANNEL_LIMITS = {
  x: 280,
  threads: 500,
  pinterest: 500,
  instagram: 2200,
  tiktok: 2200,
  youtube: 5000,
  linkedin: 3000,
  facebook: 5000,
  reddit: 10000,
}

/** Channels whose published text never gets the tag line appended (server NO_TAG_CHANNELS). */
export const NO_TAG_CHANNELS = ['x', 'reddit']

/** Length of the text that will actually publish: copy plus the #tag line where it applies. */
export function publishedLength(channel, copy = '', tags = []) {
  if (NO_TAG_CHANNELS.includes(channel) || !tags.length) return copy.length
  return copy.length + 2 + tags.map((t) => `#${t}`).join(' ').length
}

export const TONES = ['Friendly', 'Professional', 'Playful', 'Bold', 'Informative']

export const TOPUP_PACKS = [
  { credits: 400, price: 10 },
  { credits: 1200, price: 25 },
]

export function channelLabel(id) {
  return CHANNEL_LABELS[id] || (id ? id.charAt(0).toUpperCase() + id.slice(1) : '')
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

/**
 * Same auth as apiFetch in backendApi.js, but the thrown error keeps the
 * server's `code` and HTTP `status` so pages can show AI_NOT_CONFIGURED,
 * CREDITS_EXHAUSTED and PLAN_REQUIRED states.
 */
async function aiFetch(path, { method = 'GET', body } = {}) {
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
    err.code = data.code || (res.status === 404 ? 'NOT_AVAILABLE' : res.status === 402 ? 'CREDITS_EXHAUSTED' : '')
    throw err
  }
  return data
}

export function fetchAiCredits() {
  return aiFetch('/ai/credits')
}

export function generateIdeas({ topic, channels, tone, count, productRef }) {
  return aiFetch('/ai/ideas', { method: 'POST', body: { topic, channels, tone, count, productRef } })
}

export function listIdeas(status = '') {
  return aiFetch(`/ai/ideas${status ? `?status=${encodeURIComponent(status)}` : ''}`)
}

export function updateIdea(id, { copy, tags }) {
  return aiFetch(`/ai/ideas/${encodeURIComponent(id)}`, { method: 'PATCH', body: { copy, tags } })
}

export function approveIdea(id, { channels, scheduledAt } = {}) {
  let timezone
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
  } catch {
    /* server defaults to UTC */
  }
  return aiFetch(`/ai/ideas/${encodeURIComponent(id)}/approve`, { method: 'POST', body: { channels, scheduledAt, timezone } })
}

export function rejectIdea(id) {
  return aiFetch(`/ai/ideas/${encodeURIComponent(id)}/reject`, { method: 'POST', body: {} })
}

export function fetchAiUsage(days = 30) {
  return aiFetch(`/ai/usage?days=${encodeURIComponent(days)}`)
}

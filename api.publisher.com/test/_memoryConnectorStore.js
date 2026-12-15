// In-memory stand-in for src/connectors/store.js (no database). Not a test file itself.
import { ACTIVE_STATUSES } from '../src/connectors/store.js'
import { encrypt } from '../src/lib/tokenVault.js'

function matches(row, filter) {
  return Object.entries(filter).every(([k, v]) => row[k] === v)
}

export function createMemoryStore() {
  const state = { profiles: [], connections: [], events: new Set() }
  return {
    state,
    async getProfile(workspaceId, provider) {
      return state.profiles.find((p) => p.workspaceId === workspaceId && p.provider === provider) || null
    },
    async saveProfile(workspaceId, provider, externalProfileId) {
      const row = { workspaceId, provider, externalProfileId }
      state.profiles = state.profiles.filter((p) => !(p.workspaceId === workspaceId && p.provider === provider))
      state.profiles.push(row)
      return row
    },
    async findProfileByExternalId(provider, externalProfileId) {
      return state.profiles.find((p) => p.provider === provider && p.externalProfileId === externalProfileId) || null
    },
    async listConnections(workspaceId, filter = {}) {
      return state.connections.filter((c) => c.workspaceId === workspaceId && matches(c, filter)).map((c) => ({ ...c }))
    },
    async countActive(workspaceId, via) {
      return state.connections.filter(
        (c) => c.workspaceId === workspaceId && c.via === via && ACTIVE_STATUSES.includes(c.status),
      ).length
    },
    async upsertConnection(workspaceId, provider, externalAccountId, patch = {}) {
      const { secret, ...rest } = patch
      let row = state.connections.find(
        (c) => c.workspaceId === workspaceId && c.provider === provider && c.externalAccountId === externalAccountId,
      )
      if (!row) {
        row = { workspaceId, provider, externalAccountId, status: 'connected', metadata: {} }
        state.connections.push(row)
      }
      Object.assign(row, rest)
      if (secret) row.secretData = encrypt(secret)
      return { ...row }
    },
    async updateConnection(workspaceId, externalAccountId, patch) {
      const row = state.connections.find((c) => c.workspaceId === workspaceId && c.externalAccountId === externalAccountId)
      if (!row) return null
      for (const [k, v] of Object.entries(patch)) {
        if (k.startsWith('metadata.')) row.metadata = { ...row.metadata, [k.slice(9)]: v }
        else row[k] = v
      }
      return { ...row }
    },
    async recordEvent(provider, eventId) {
      const key = `${provider}:${eventId}`
      if (state.events.has(key)) return false
      state.events.add(key)
      return true
    },
    async forgetEvent(provider, eventId) {
      state.events.delete(`${provider}:${eventId}`)
    },
  }
}

/** Mocked fetch for the Zernio API: routes by "METHOD path", records every call. */
export function mockZernioFetch(routes) {
  const calls = []
  const fetchImpl = async (url, init = {}) => {
    const u = new URL(String(url))
    const method = init.method || 'GET'
    const call = {
      method,
      path: u.pathname,
      query: Object.fromEntries(u.searchParams),
      headers: init.headers || {},
      body: init.body ? JSON.parse(init.body) : undefined,
    }
    calls.push(call)
    const handler = routes[`${method} ${u.pathname}`]
    if (!handler) throw new Error(`unexpected fetch ${method} ${u.pathname}`)
    const { status = 200, body = {} } = await handler(call)
    return Response.json(body, { status })
  }
  return { fetchImpl, calls }
}

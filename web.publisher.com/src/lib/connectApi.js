import { apiFetch } from './backendApi.js'

/** Channels plus this workspace's connection status. `refresh` re-checks with the provider. */
export function fetchConnectChannels({ refresh = false } = {}) {
  return apiFetch(`/connect/channels${refresh ? '?refresh=1' : ''}`)
}

/** Returns { authUrl }; the browser then goes there to finish connecting. */
export function startChannelConnect(channelId) {
  return apiFetch(`/connect/${encodeURIComponent(channelId)}/start`, { method: 'POST' })
}

export function disconnectChannel(channelId, accountId) {
  const q = accountId ? `?accountId=${encodeURIComponent(accountId)}` : ''
  return apiFetch(`/connect/${encodeURIComponent(channelId)}${q}`, { method: 'DELETE' })
}

/**
 * Connectors: one contract for every way a customer connects a channel.
 * ========================================================================
 *
 * Goal: customers connect channels with a click and never paste tokens or API keys.
 * Per-customer credentials live only in the database, per workspace (ApiConfig for the
 * native OAuth apps, ChannelConnection for aggregator accounts, secrets encrypted with
 * lib/tokenVault.js). Env holds platform-level values only (ZERNIO_API_KEY,
 * ZERNIO_WEBHOOK_SECRET, our own OAuth app ids).
 *
 * Adapter contract (every adapter object has these members):
 *
 *   id, label, description   channel id (registry key) and plain copy for the UI
 *   via                      'zernio' | 'native'
 *   feature                  plan feature required to connect (requirePlanFeature)
 *   optional                 true = listed only when ENABLE_OPTIONAL_CHANNELS is on
 *
 *   capabilities()           -> { available, publish, media: [...], countsTowardLimit }
 *   connect(ctx)             -> Promise<{ authUrl }>   browser goes to authUrl (hosted connect)
 *   handleCallback(...)      zernio: ({ rawBody, headers }) -> { status, body } (webhook)
 *                            native: (code, state) -> provider OAuth callback
 *   status(ctx)              -> Promise<{ status: connected | needs_reconnect | not_connected,
 *                                         accounts: [{ id, displayName, status }] }>
 *   publish(ctx, post)       -> Promise<publisher result>  post = { text, imageUrl,
 *                                         idempotencyKey, options }
 *   disconnect(ctx, opts)    -> Promise<{ ok, disconnected }>  opts = { accountId? }
 *
 *   ctx = { workspaceId, plan }. workspaceId always comes from req.workspaceId, never
 *   from the request body, so one workspace cannot act on another's connections.
 *
 * Errors meant for customers are ConnectorError (connectors/errors.js) with plain copy.
 * Adding a channel: write or reuse an adapter, then add it to REGISTRY below.
 */
import { createZernioAdapter, syncZernioAccounts } from './zernio.js'
import { createNativeAdapter } from './native.js'
import { connectorStore } from './store.js'
import { adapterMeta, nativeAppReady, configChannels, storeChannels } from './catalog.js'
import { getWorkspaceConfig } from '../lib/configStore.js'
import { listStores } from '../stores/index.js'

/**
 * Instagram, Facebook, Threads and Pinterest can also go through Zernio. They stay off
 * until publish routing for them moves to Zernio: today routes/publish.js and the legacy
 * paste-token publishers still own them. TODO(owner decision): switch on after that move.
 */
export const ENABLE_OPTIONAL_CHANNELS = false

const REGISTRY = {
  tiktok: createZernioAdapter({ id: 'tiktok', label: 'TikTok', description: 'Post videos and photos to TikTok.' }),
  youtube: createZernioAdapter({
    id: 'youtube',
    label: 'YouTube',
    description: 'Upload videos and Shorts to YouTube.',
  }),
  x: createZernioAdapter({ id: 'x', label: 'X (Twitter)', description: 'Post updates to X.' }),
  instagram: createZernioAdapter({
    id: 'instagram',
    label: 'Instagram',
    description: 'Post photos to Instagram.',
    optional: true,
  }),
  facebook: createZernioAdapter({
    id: 'facebook',
    label: 'Facebook',
    description: 'Post to your Facebook Page.',
    optional: true,
  }),
  threads: createZernioAdapter({ id: 'threads', label: 'Threads', description: 'Post to Threads.', optional: true }),
  pinterest: createZernioAdapter({
    id: 'pinterest',
    label: 'Pinterest',
    description: 'Pin images to your boards.',
    optional: true,
  }),
  linkedin: createNativeAdapter('linkedin'),
  reddit: createNativeAdapter('reddit'),
  gmail: createNativeAdapter('gmail'),
}

/** Channels the scheduler publishes through an adapter (lib/publishers/index.js). */
export const CONNECTOR_PUBLISH_CHANNELS = ['tiktok', 'youtube', 'x']

function isListed(adapter) {
  return !adapter.optional || ENABLE_OPTIONAL_CHANNELS
}

/** Adapter for a channel id, or null when unknown or switched off. */
export function getAdapter(id) {
  const adapter = Object.hasOwn(REGISTRY, id) ? REGISTRY[id] : null
  return adapter && isListed(adapter) ? adapter : null
}

export function listAdapters() {
  return Object.values(REGISTRY).filter(isListed)
}

/**
 * Channel list for GET /api/connect/channels. `refresh` pulls accounts from Zernio first.
 * Adapter channels come first, then every other integration from connectors/catalog.js
 * (paste-token, guided, Google via Gmail). Each entry carries group, method and help;
 * statuses come from ApiConfig flags only, never secret values.
 */
export async function listChannels(ctx, { refresh = false } = {}) {
  if (refresh) await syncZernioAccounts(ctx.workspaceId)
  const config = await getWorkspaceConfig(ctx.workspaceId)
  const out = []
  for (const adapter of listAdapters()) {
    const caps = adapter.capabilities()
    const state = await adapter.status(ctx)
    out.push({
      id: adapter.id,
      label: adapter.label,
      description: adapter.description,
      via: adapter.via,
      feature: adapter.feature,
      available: caps.available,
      countsTowardLimit: caps.countsTowardLimit,
      status: state.status,
      accounts: state.accounts,
      ...adapterMeta(adapter),
      ...(adapter.via === 'native' ? { appReady: nativeAppReady(adapter.id, config) } : {}),
    })
  }
  out.push(...configChannels(config, new Set(out.map((c) => c.id))))
  try {
    const listed = new Set(out.map((c) => c.id))
    const stores = await listStores(ctx.workspaceId)
    out.push(...storeChannels(stores).filter((c) => !listed.has(c.id)))
  } catch {
    /* Marketplace catalog store unavailable in some test/bootstrap paths */
  }
  return out
}

/** Accounts counted against the plan's Zernio limit. */
export function countLimitedAccounts(workspaceId) {
  return connectorStore().countActive(workspaceId, 'zernio')
}

/** Publish one channel through its adapter (used by lib/publishers/index.js). */
export async function publishViaConnector(channel, ctx, post) {
  const adapter = getAdapter(channel)
  if (!adapter || !adapter.capabilities().publish) {
    throw new Error(`${channel} cannot be published through a connector.`)
  }
  return adapter.publish(ctx, post)
}

import { connectorStore, ACTIVE_STATUSES } from './store.js'
import { ConnectorError } from './errors.js'
import {
  ZernioError,
  isZernioConfigured,
  createProfile,
  findProfilesByExternalId,
  getConnectUrl,
  listAccounts,
  deleteAccount,
  createPost,
  verifyWebhookSignature,
} from './zernioClient.js'
import { zernioAccountLimit } from '../lib/plans.js'
import { webPublicBase } from '../lib/publicUrl.js'
import { logger } from '../lib/logger.js'

const PROVIDER = 'zernio'

/** Our channel id -> Zernio platform id (docs: GET /v1/connect/{platform}). */
export const ZERNIO_PLATFORMS = {
  tiktok: 'tiktok',
  youtube: 'youtube',
  x: 'twitter',
  instagram: 'instagram',
  facebook: 'facebook',
  threads: 'threads',
  pinterest: 'pinterest',
}

const CHANNEL_BY_PLATFORM = Object.fromEntries(
  Object.entries(ZERNIO_PLATFORMS).map(([channel, platform]) => [platform, channel]),
)

export function channelForPlatform(platform) {
  return CHANNEL_BY_PLATFORM[String(platform || '').toLowerCase()] || null
}

function notAvailable() {
  return new ConnectorError('NOT_AVAILABLE', 'This channel is not available yet. Please check back soon.', {
    status: 503,
  })
}

/** Turn a Zernio failure into a plain message; the detail goes to the log only. */
function partnerError(err, action) {
  logger.warn(`Zernio ${action} failed`, { status: err.status, code: err.code, error: err.message })
  if (err instanceof ZernioError && err.status === 429) {
    return new ConnectorError('RATE_LIMITED', 'Too many requests right now. Please try again in a minute.', {
      status: 429,
    })
  }
  return new ConnectorError('PARTNER_ERROR', 'We could not reach this channel right now. Please try again shortly.', {
    status: 502,
  })
}

/** One Zernio profile per workspace, tagged with externalId = workspaceId. */
export async function ensureZernioProfile(workspaceId) {
  const store = connectorStore()
  const existing = await store.getProfile(workspaceId, PROVIDER)
  if (existing?.externalProfileId) return existing.externalProfileId

  let profileId = ''
  try {
    const profile = await createProfile({ name: `Publisher Suite ${workspaceId}`, externalId: workspaceId })
    profileId = profile?._id || ''
  } catch (err) {
    if (!(err instanceof ZernioError) || err.status !== 409) throw err
    // profile_external_id_conflict: reuse the profile that already carries our externalId.
    profileId = err.details?.existingProfileId || ''
    if (!profileId) {
      const found = await findProfilesByExternalId(workspaceId)
      profileId = found[0]?._id || ''
    }
  }
  if (!profileId) throw new ZernioError('Zernio profile id missing', { code: 'NO_PROFILE' })
  await store.saveProfile(workspaceId, PROVIDER, profileId)
  return profileId
}

/** Build the POST /v1/posts body for one channel and its connected accounts. */
export function buildZernioPostPayload({ channel, accountIds, text, imageUrl, options = {} }) {
  const platform = ZERNIO_PLATFORMS[channel]
  const payload = {
    content: text || '',
    platforms: accountIds.map((accountId) => ({ platform, accountId })),
    publishNow: true,
  }
  if (imageUrl) payload.mediaItems = [{ type: 'image', url: imageUrl }]
  // TODO(tiktok): TikTok needs privacyLevel (from the creator info API) plus the user's own
  // contentPreviewConfirmed and expressConsentGiven. The composer has no UI for them yet, so
  // they pass through only when the caller supplies them; we never set consent on a user's behalf.
  if (channel === 'tiktok' && options.tiktokSettings && typeof options.tiktokSettings === 'object') {
    payload.tiktokSettings = options.tiktokSettings
  }
  return payload
}

/** Map a POST /v1/posts response to the publisher result shape used by the scheduler. */
export function mapZernioPostResult(channel, { status, data }) {
  const post = data?.post || {}
  const targets = Array.isArray(post.platforms) ? post.platforms : []
  const results = Array.isArray(data?.platformResults) ? data.platformResults : []
  const failed = [...results, ...targets].filter((t) => t?.status === 'failed')
  if (status === 207 && failed.length) {
    const reason = failed.map((t) => t.error || t.errorMessage).filter(Boolean)[0]
    throw new Error(reason || 'The post could not be published.')
  }
  const first = targets.find((t) => t?.platformPostUrl) || targets[0] || {}
  return {
    platform: channel,
    ok: true,
    postId: post._id || '',
    url: first.platformPostUrl || '',
    mode: 'zernio',
    ...(status === 202 || post.status === 'publishing' ? { pending: true } : {}),
  }
}

/** Pull this workspace's accounts from Zernio (fallback when a webhook was missed). */
export async function syncZernioAccounts(workspaceId) {
  if (!isZernioConfigured()) return { synced: false }
  const store = connectorStore()
  const profile = await store.getProfile(workspaceId, PROVIDER)
  if (!profile?.externalProfileId) return { synced: false }
  let accounts
  try {
    accounts = await listAccounts(profile.externalProfileId)
  } catch (err) {
    logger.warn('Zernio account sync failed', { status: err.status, error: err.message })
    return { synced: false }
  }
  const seen = new Set()
  for (const a of accounts) {
    const channel = channelForPlatform(a.platform)
    if (!channel || !a._id) continue
    seen.add(String(a._id))
    await store.upsertConnection(workspaceId, channel, String(a._id), {
      via: PROVIDER,
      status: a.isActive === false || a.needsReconnection ? 'needs_reconnect' : 'connected',
      displayName: a.displayName || a.username || '',
      externalProfileId: profile.externalProfileId,
      metadata: { username: a.username || '', platform: a.platform },
    })
  }
  const stored = await store.listConnections(workspaceId, { via: PROVIDER })
  for (const c of stored) {
    if (ACTIVE_STATUSES.includes(c.status) && !seen.has(c.externalAccountId)) {
      await store.updateConnection(workspaceId, c.externalAccountId, {
        status: 'disconnected',
        disconnectedAt: new Date(),
      })
    }
  }
  return { synced: true, count: seen.size }
}

/**
 * POST /api/webhooks/zernio. Returns { status, body } for the route to send.
 * Verified first, then de-duplicated by event id, then applied to the owning workspace.
 */
export async function handleZernioWebhook({ rawBody, headers = {} }) {
  const secret = process.env.ZERNIO_WEBHOOK_SECRET?.trim()
  if (!secret) return { status: 503, body: { ok: false, error: 'Webhook not configured' } }
  const signature = headers['x-zernio-signature'] || headers['x-late-signature']
  if (!Buffer.isBuffer(rawBody) || !verifyWebhookSignature(rawBody, signature, secret)) {
    return { status: 401, body: { ok: false, error: 'Invalid signature' } }
  }

  let event
  try {
    event = JSON.parse(rawBody.toString('utf8'))
  } catch {
    return { status: 400, body: { ok: false, error: 'Invalid JSON' } }
  }
  const eventId = String(event?.id || headers['x-zernio-event-id'] || '')
  if (!eventId) return { status: 400, body: { ok: false, error: 'Missing event id' } }

  const store = connectorStore()
  const fresh = await store.recordEvent(PROVIDER, eventId, String(event.event || ''))
  if (!fresh) return { status: 200, body: { ok: true, duplicate: true } }

  try {
    const outcome = await applyZernioEvent(event)
    return { status: 200, body: { ok: true, ...outcome } }
  } catch (err) {
    // Let Zernio retry: forget the id so the redelivery is processed.
    await store.forgetEvent(PROVIDER, eventId).catch(() => {})
    logger.error('Zernio webhook processing failed', { event: event.event, error: err.message })
    return { status: 500, body: { ok: false, error: 'Processing failed' } }
  }
}

async function applyZernioEvent(event) {
  const type = event.event
  if (type !== 'account.connected' && type !== 'account.disconnected') {
    // TODO: post.published / post.failed could update ScheduledPost results here.
    return { ignored: 'event_type' }
  }
  const account = event.account || {}
  const channel = channelForPlatform(account.platform)
  if (!channel || !account.accountId || !account.profileId) return { ignored: 'account' }

  const store = connectorStore()
  const profile = await store.findProfileByExternalId(PROVIDER, String(account.profileId))
  if (!profile) return { ignored: 'unknown_profile' }
  const tagged = Array.isArray(event.profiles)
    ? event.profiles.find((p) => String(p?.id) === String(account.profileId))
    : null
  if (tagged?.externalId && tagged.externalId !== profile.workspaceId) {
    logger.warn('Zernio webhook externalId does not match stored profile', { profileId: account.profileId })
    return { ignored: 'profile_mismatch' }
  }

  const workspaceId = profile.workspaceId
  const accountId = String(account.accountId)
  if (type === 'account.connected') {
    // TODO(owner decision): a customer can pick several accounts on the hosted screen and pass
    // the plan limit here. Limits are enforced when a connect starts; decide whether to auto-remove extras.
    await store.upsertConnection(workspaceId, channel, accountId, {
      via: PROVIDER,
      status: 'connected',
      displayName: account.displayName || account.username || '',
      externalProfileId: String(account.profileId),
      metadata: { username: account.username || '', platform: account.platform },
      connectedAt: new Date(),
      disconnectedAt: null,
    })
    return { applied: 'connected', channel }
  }
  await store.updateConnection(workspaceId, accountId, {
    status: account.disconnectionType === 'intentional' ? 'disconnected' : 'needs_reconnect',
    disconnectedAt: new Date(),
    'metadata.reason': String(account.reason || ''),
  })
  return { applied: 'disconnected', channel }
}

/** Adapter for one Zernio-routed channel (same contract as connectors/index.js). */
export function createZernioAdapter({ id, label, description, optional = false }) {
  const platform = ZERNIO_PLATFORMS[id]
  return {
    id,
    label,
    description,
    via: PROVIDER,
    feature: 'compose',
    optional,

    capabilities() {
      return {
        available: isZernioConfigured(),
        publish: true,
        media: ['image'],
        countsTowardLimit: true,
      }
    },

    async connect({ workspaceId, plan }) {
      if (!isZernioConfigured()) throw notAvailable()
      const store = connectorStore()
      const limit = zernioAccountLimit(plan)
      const used = await store.countActive(workspaceId, PROVIDER)
      if (used >= limit) {
        throw new ConnectorError(
          'CHANNEL_LIMIT',
          `Your plan allows ${limit} connected accounts and you have ${used}. Disconnect one or upgrade your plan to add more.`,
          { status: 403, limit, used },
        )
      }
      try {
        const profileId = await ensureZernioProfile(workspaceId)
        const { authUrl } = await getConnectUrl(platform, {
          profileId,
          redirectUrl: `${webPublicBase()}/connect`,
        })
        return { authUrl }
      } catch (err) {
        throw partnerError(err, 'connect')
      }
    },

    handleCallback: handleZernioWebhook,

    async status({ workspaceId }) {
      const rows = await connectorStore().listConnections(workspaceId, { provider: id, via: PROVIDER })
      const accounts = rows
        .filter((r) => ACTIVE_STATUSES.includes(r.status))
        .map((r) => ({ id: r.externalAccountId, displayName: r.displayName, status: r.status }))
      const state = accounts.some((a) => a.status === 'connected')
        ? 'connected'
        : accounts.length
          ? 'needs_reconnect'
          : 'not_connected'
      return { status: state, accounts }
    },

    async publish({ workspaceId }, post) {
      const rows = await connectorStore().listConnections(workspaceId, {
        provider: id,
        via: PROVIDER,
        status: 'connected',
      })
      if (!rows.length) throw new Error(`${label} is not connected. Connect it on the Connect page.`)
      const payload = buildZernioPostPayload({
        channel: id,
        accountIds: rows.map((r) => r.externalAccountId),
        text: post.text,
        imageUrl: post.imageUrl,
        options: post.options,
      })
      const res = await createPost(payload, { idempotencyKey: post.idempotencyKey })
      return mapZernioPostResult(id, res)
    },

    async disconnect({ workspaceId }, { accountId } = {}) {
      const store = connectorStore()
      const rows = (await store.listConnections(workspaceId, { provider: id, via: PROVIDER })).filter(
        (r) => ACTIVE_STATUSES.includes(r.status) && (!accountId || r.externalAccountId === accountId),
      )
      if (accountId && !rows.length) {
        throw new ConnectorError('NOT_FOUND', 'That account is not connected.', { status: 404 })
      }
      for (const row of rows) {
        try {
          await deleteAccount(row.externalAccountId)
        } catch (err) {
          throw partnerError(err, 'disconnect')
        }
        await store.updateConnection(workspaceId, row.externalAccountId, {
          status: 'disconnected',
          disconnectedAt: new Date(),
        })
      }
      return { ok: true, disconnected: rows.length }
    },
  }
}

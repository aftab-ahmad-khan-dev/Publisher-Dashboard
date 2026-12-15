import { Router } from 'express'
import { requirePlanFeature } from '../middleware/planGate.js'
import { getBillingMe } from '../lib/subscription.js'
import { zernioAccountLimit } from '../lib/plans.js'
import { ensureDbConnected } from '../lib/dbInit.js'
import { logger } from '../lib/logger.js'
import { getAdapter, listChannels, countLimitedAccounts } from '../connectors/index.js'
import { ConnectorError } from '../connectors/errors.js'
import { handleZernioWebhook } from '../connectors/zernio.js'

/**
 * One Connect screen for every channel (see src/connectors/index.js for the contract).
 * All routes are scoped to req.workspaceId; nothing here reads a workspace id from the client.
 */
const router = Router()

function sendConnectorError(res, err) {
  return res.status(err.status || 400).json({ ok: false, code: err.code, error: err.message, ...err.extra })
}

function withAdapter(req, res, next) {
  const adapter = getAdapter(String(req.params.provider || '').toLowerCase())
  if (!adapter) return res.status(404).json({ ok: false, code: 'UNKNOWN_CHANNEL', error: 'Unknown channel.' })
  req.adapter = adapter
  next()
}

/** Connecting needs an active plan that includes the channel's feature. */
function requireAdapterFeature(req, res, next) {
  return requirePlanFeature(req.adapter.feature)(req, res, next)
}

router.get('/connect/channels', async (req, res) => {
  if (!req.workspaceId) return res.status(401).json({ ok: false, error: 'Unauthorized' })
  const me = await getBillingMe(req)
  const ctx = { workspaceId: req.workspaceId, plan: me.plan }
  const refresh = req.query.refresh === '1' || req.query.refresh === 'true'
  const channels = await listChannels(ctx, { refresh })
  res.json({
    ok: true,
    plan: me.plan,
    limit: zernioAccountLimit(me.plan),
    used: await countLimitedAccounts(req.workspaceId),
    channels,
  })
})

router.post('/connect/:provider/start', withAdapter, requireAdapterFeature, async (req, res) => {
  const ctx = { workspaceId: req.workspaceId, plan: req.subscription?.plan || 'none' }
  try {
    const { authUrl } = await req.adapter.connect(ctx)
    res.json({ ok: true, authUrl })
  } catch (err) {
    if (err instanceof ConnectorError) return sendConnectorError(res, err)
    throw err
  }
})

/** Disconnect is allowed without an active plan, so customers can always remove access. */
router.delete('/connect/:provider', withAdapter, async (req, res) => {
  if (!req.workspaceId) return res.status(401).json({ ok: false, error: 'Unauthorized' })
  const accountId = typeof req.query.accountId === 'string' ? req.query.accountId : undefined
  try {
    const out = await req.adapter.disconnect({ workspaceId: req.workspaceId }, { accountId })
    res.json({ ok: true, ...out })
  } catch (err) {
    if (err instanceof ConnectorError) return sendConnectorError(res, err)
    throw err
  }
})

export default router

/**
 * POST /api/webhooks/zernio. Mounted in server.js before express.json() and before
 * Clerk, with express.raw(), because the signature covers the exact raw bytes.
 */
export async function zernioWebhookHandler(req, res) {
  try {
    await ensureDbConnected()
    const { status, body } = await handleZernioWebhook({ rawBody: req.body, headers: req.headers })
    res.status(status).json(body)
  } catch (err) {
    logger.error('Zernio webhook error', { error: err.message })
    res.status(500).json({ ok: false, error: 'Webhook error' })
  }
}

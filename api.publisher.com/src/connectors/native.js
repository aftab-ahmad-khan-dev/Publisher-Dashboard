import { startLinkedInAuth, handleLinkedInCallback } from '../lib/linkedinOAuth.js'
import { startRedditAuth, handleRedditCallback } from '../lib/redditOAuth.js'
import { startGmailAuth, handleGmailCallback } from '../lib/gmailOAuth.js'
import {
  getWorkspaceConfig,
  saveLinkedInConfig,
  saveRedditConfig,
  saveGmailConfig,
} from '../lib/configStore.js'
import { canPublishLinkedIn, isRedditConfigured } from '../lib/platforms.js'
import { ConnectorError } from './errors.js'
import { logger } from '../lib/logger.js'

/**
 * Our own OAuth apps (LinkedIn, Reddit, Gmail) behind the connector contract.
 * The OAuth code in lib/*OAuth.js is reused as is: start returns the provider URL,
 * the existing /api/auth/<provider>/callback routes finish the flow and store the
 * tokens encrypted in ApiConfig. ApiConfig stays the source of truth for status.
 * Publishing for these channels stays in lib/publishers (unchanged).
 */
const CLEAR = '__CLEAR__'

const NATIVE = {
  linkedin: {
    label: 'LinkedIn',
    description: 'Share posts to your LinkedIn profile.',
    feature: 'compose',
    start: startLinkedInAuth,
    callback: handleLinkedInCallback,
    isConnected: (config) => canPublishLinkedIn(config.linkedin),
    displayName: () => '',
    clear: (ws) => saveLinkedInConfig(ws, { accessToken: CLEAR, refreshToken: CLEAR, tokenExpiresAt: null }),
  },
  reddit: {
    label: 'Reddit',
    description: 'Post to your subreddit.',
    feature: 'compose',
    start: startRedditAuth,
    callback: handleRedditCallback,
    isConnected: (config) => isRedditConfigured(config.reddit),
    displayName: (config) => (config.reddit?.subreddit ? `r/${config.reddit.subreddit}` : ''),
    clear: (ws) => saveRedditConfig(ws, { refreshToken: CLEAR }),
  },
  gmail: {
    label: 'Gmail',
    description: 'Send Mail Box campaigns from your Gmail.',
    feature: 'email',
    start: startGmailAuth,
    callback: handleGmailCallback,
    isConnected: (config) => Boolean(config.gmail?.refreshToken?.trim()),
    displayName: (config) => config.gmail?.fromEmail || '',
    clear: (ws) => saveGmailConfig(ws, { accessToken: CLEAR, refreshToken: CLEAR, tokenExpiresAt: null }),
  },
}

export const NATIVE_CHANNELS = Object.keys(NATIVE)

export function createNativeAdapter(id) {
  const def = NATIVE[id]
  if (!def) throw new Error(`Unknown native connector: ${id}`)
  return {
    id,
    label: def.label,
    description: def.description,
    via: 'native',
    feature: def.feature,
    optional: false,

    capabilities() {
      // Publishing for native channels runs through lib/publishers, not this adapter.
      return { available: true, publish: false, media: [], countsTowardLimit: false }
    },

    async connect({ workspaceId }) {
      try {
        return { authUrl: await def.start(workspaceId) }
      } catch (err) {
        // Missing app credentials or settings: the existing messages are technical.
        logger.warn(`${def.label} connect could not start`, { error: err.message })
        throw new ConnectorError(
          'SETUP_REQUIRED',
          `${def.label} needs a one-time setup before it can connect. Open Integrations to finish it, or contact support.`,
          { status: 409 },
        )
      }
    },

    /** Same as the existing /api/auth/<id>/callback route: (code, state). */
    handleCallback(code, state) {
      return def.callback(code, state)
    },

    async status({ workspaceId }) {
      const config = await getWorkspaceConfig(workspaceId)
      if (!def.isConnected(config)) return { status: 'not_connected', accounts: [] }
      return {
        status: 'connected',
        accounts: [{ id, displayName: def.displayName(config), status: 'connected' }],
      }
    },

    async publish() {
      throw new ConnectorError('NOT_SUPPORTED', `${def.label} publishing runs through the existing publisher.`)
    },

    async disconnect({ workspaceId }) {
      await def.clear(workspaceId)
      return { ok: true, disconnected: 1 }
    },
  }
}

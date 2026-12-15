import { getWorkspaceConfig, saveRedditConfig } from './configStore.js'
import { logger } from './logger.js'
import { getRedditEnvSetup, resolveRedditCredentials } from './redditSetup.js'
import { createOAuthState, verifyOAuthState } from './oauthState.js'

const SCOPES = ['submit', 'read', 'identity']
const REDDIT_CALLBACK_PATH = '/api/auth/reddit/callback'

export function getRedditRedirectUri() {
  const fromEnv = process.env.REDDIT_REDIRECT_URI?.trim()
  if (fromEnv) return fromEnv.replace(/\/$/, '')
  return `http://127.0.0.1:3001${REDDIT_CALLBACK_PATH}`
}

export async function startRedditAuth(workspaceId) {
  const config = await getWorkspaceConfig(workspaceId)
  const creds = resolveRedditCredentials(config)
  const setup = getRedditEnvSetup(config)

  if (!creds.clientId || !creds.clientSecret) {
    throw new Error(
      'Reddit Client ID and Secret are required. Paste them in API Config → Save Reddit now, or set REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET in api .env.',
    )
  }
  if (!creds.subreddit) {
    throw new Error('Subreddit is required before Connect Reddit (e.g. technology — no r/ prefix).')
  }

  const redirectUri = getRedditRedirectUri()
  const state = createOAuthState(workspaceId, { provider: 'reddit' })
  const params = new URLSearchParams({
    client_id: creds.clientId,
    response_type: 'code',
    state,
    redirect_uri: redirectUri,
    duration: 'permanent',
    scope: SCOPES.join(' '),
  })

  logger.info('Reddit OAuth → reddit.com (add this redirect URI on your Reddit app)', {
    redirectUri,
    clientId: creds.clientId,
    subreddit: creds.subreddit,
  })

  return `https://www.reddit.com/api/v1/authorize?${params}`
}

export async function handleRedditCallback(code, state) {
  const pending = verifyOAuthState(state, { provider: 'reddit' })
  if (!pending) {
    throw new Error(
      'Invalid or expired OAuth state. Click Connect Reddit again (finish within 10 minutes).',
    )
  }

  const config = await getWorkspaceConfig(pending.workspaceId)
  const creds = resolveRedditCredentials(config)
  const redirectUri = getRedditRedirectUri()
  const userAgent = creds.userAgent || 'PulsePublisher/1.0'

  const auth = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64')
  const tokenRes = await fetch('https://www.reddit.com/api/v1/access_token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': userAgent,
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
    }),
  })

  const tokenData = await tokenRes.json().catch(() => ({}))
  if (!tokenRes.ok) {
    const msg = tokenData.error || tokenData.message || 'Reddit token exchange failed'
    if (msg === 'invalid_client' || /invalid client/i.test(String(msg))) {
      throw new Error(
        'Invalid Reddit client ID or secret. Copy both from reddit.com/prefs/apps → your app → update .env and Save Reddit now.',
      )
    }
    throw new Error(msg)
  }

  await saveRedditConfig(pending.workspaceId, {
    clientId: creds.clientId,
    clientSecret: creds.clientSecret,
    refreshToken: tokenData.refresh_token,
    subreddit: creds.subreddit,
    userAgent: creds.userAgent,
  })

  return {
    workspaceId: pending.workspaceId,
    username: tokenData.scope,
  }
}

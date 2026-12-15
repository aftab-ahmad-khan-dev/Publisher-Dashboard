// Reddit and Gmail OAuth use the shared signed state (lib/oauthState.js).
// ApiConfig is stubbed in memory and fetch is mocked: no database, no network.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { ApiConfig } from '../src/models/ApiConfig.js'
import { getWorkspaceConfig, saveGmailConfig, saveRedditConfig } from '../src/lib/configStore.js'
import { createOAuthState, verifyOAuthState, OAUTH_STATE_TTL_MS } from '../src/lib/oauthState.js'
import { startRedditAuth, handleRedditCallback } from '../src/lib/redditOAuth.js'
import { startGmailAuth, handleGmailCallback } from '../src/lib/gmailOAuth.js'
import authRouter from '../src/routes/auth.js'

const WS = 'user_ws_a'
const original = { findOne: ApiConfig.findOne, findOneAndUpdate: ApiConfig.findOneAndUpdate }
const originalFetch = globalThis.fetch
const clone = (v) => (v == null ? v : structuredClone(v))
let store
let savedEnv
let fetchCalls

beforeEach(() => {
  savedEnv = { ...process.env }
  for (const name of Object.keys(process.env)) {
    if (/^(REDDIT_|GMAIL_|WEB_URL|API_URL|API_PUBLIC|PUBLIC_|VERCEL|CRON_SECRET)/.test(name)) {
      delete process.env[name]
    }
  }
  process.env.OAUTH_STATE_SECRET = 'test-state-secret'
  process.env.ENCRYPTION_KEY = crypto.randomBytes(32).toString('base64')
  process.env.NODE_ENV = 'test'

  store = null
  ApiConfig.findOne = () => ({
    lean: async () => clone(store),
    then: (ok, fail) =>
      Promise.resolve(store ? { toObject: () => clone(store) } : null).then(ok, fail),
  })
  ApiConfig.findOneAndUpdate = async (_filter, update) => {
    store = { ...(store || {}), ...clone(update) }
    return store
  }

  fetchCalls = []
  globalThis.fetch = async (url, init = {}) => {
    const href = String(url)
    fetchCalls.push({ url: href, body: init.body ? String(init.body) : '' })
    if (href === 'https://www.reddit.com/api/v1/access_token') {
      return Response.json({ refresh_token: 'reddit-rt', scope: 'submit read identity' })
    }
    if (href === 'https://oauth2.googleapis.com/token') {
      return Response.json({ access_token: 'g-at', refresh_token: 'g-rt', expires_in: 3600 })
    }
    if (href === 'https://www.googleapis.com/oauth2/v2/userinfo') {
      return Response.json({ email: 'owner@example.com' })
    }
    throw new Error(`unexpected fetch ${href}`)
  }
})

afterEach(() => {
  Object.assign(ApiConfig, original)
  globalThis.fetch = originalFetch
  for (const name of Object.keys(process.env)) {
    if (!(name in savedEnv)) delete process.env[name]
  }
  Object.assign(process.env, savedEnv)
})

const seedReddit = () =>
  saveRedditConfig(WS, { clientId: 'reddit-id', clientSecret: 'reddit-secret', subreddit: 'test' })
const seedGmail = () => saveGmailConfig(WS, { clientId: 'gmail-id', clientSecret: 'gmail-secret' })
const stateFrom = (url) => new URL(url).searchParams.get('state')

/** Pre-migration format ({w,t} HMAC) that may be in flight at deploy. */
function legacyState(workspaceId) {
  const body = Buffer.from(JSON.stringify({ w: workspaceId, t: Date.now() })).toString('base64url')
  const sig = crypto.createHmac('sha256', 'test-state-secret').update(body).digest('base64url')
  return `${body}.${sig}`
}

function forgeWorkspace(state, workspaceId) {
  const [body, sig] = state.split('.')
  const payload = JSON.parse(Buffer.from(body, 'base64url').toString())
  payload.w = workspaceId
  return `${Buffer.from(JSON.stringify(payload)).toString('base64url')}.${sig}`
}

/** Drive the auth router without a server; resolves on redirect/json/next. */
function hit(path, { workspaceId } = {}) {
  const url = new URL(path, 'http://api.test')
  return new Promise((resolve, reject) => {
    const req = {
      method: 'GET',
      url: url.pathname + url.search,
      query: Object.fromEntries(url.searchParams),
      headers: {},
      workspaceId,
    }
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code
        return this
      },
      redirect: (location) => resolve({ redirect: location }),
      json: (body) => resolve({ json: body }),
    }
    authRouter(req, res, (err) => (err ? resolve({ error: err }) : reject(new Error('no route'))))
  })
}

for (const [provider, start, handle, seed, otherProvider] of [
  ['reddit', startRedditAuth, handleRedditCallback, seedReddit, 'gmail'],
  ['gmail', startGmailAuth, handleGmailCallback, seedGmail, 'reddit'],
]) {
  test(`${provider}: start binds state to provider, workspace and a 10 minute expiry`, async () => {
    await seed()
    const before = Date.now()
    const state = stateFrom(await start(WS))
    const out = verifyOAuthState(state, { provider })
    assert.equal(out.workspaceId, WS)
    assert.ok(out.expiresAt >= before + OAUTH_STATE_TTL_MS && out.expiresAt <= Date.now() + OAUTH_STATE_TTL_MS)
    assert.equal(verifyOAuthState(state, { provider: otherProvider }), null)
    assert.equal(verifyOAuthState(state, { provider: 'linkedin' }), null)
    assert.notEqual(state, stateFrom(await start(WS)))
  })

  test(`${provider}: callback rejects foreign, expired, forged and legacy state without side effects`, async () => {
    await seed()
    const good = stateFrom(await start(WS))
    const snapshot = JSON.stringify(store)
    const bad = [
      undefined,
      '',
      createOAuthState(WS, { provider: otherProvider }),
      createOAuthState(WS, { provider: 'linkedin' }),
      createOAuthState(WS, { provider, now: Date.now() - OAUTH_STATE_TTL_MS - 1 }),
      forgeWorkspace(good, 'user_attacker'),
      legacyState(WS),
    ]
    for (const state of bad) {
      await assert.rejects(handle('code', state), /Invalid or expired OAuth state.*10 minutes/)
    }
    assert.equal(fetchCalls.length, 0)
    assert.equal(JSON.stringify(store), snapshot)
  })
}

test('reddit: callback exchanges the code and saves the token to the state workspace', async () => {
  await seedReddit()
  const state = stateFrom(await startRedditAuth(WS))
  const out = await handleRedditCallback('the-code', state)
  assert.equal(out.workspaceId, WS)
  assert.equal(fetchCalls.length, 1)
  assert.match(fetchCalls[0].body, /code=the-code/)
  assert.equal((await getWorkspaceConfig(WS)).reddit.refreshToken, 'reddit-rt')
})

test('gmail: callback exchanges the code and saves tokens to the state workspace', async () => {
  await seedGmail()
  const state = stateFrom(await startGmailAuth(WS))
  const out = await handleGmailCallback('the-code', state)
  assert.deepEqual(out, { workspaceId: WS, fromEmail: 'owner@example.com' })
  assert.match(fetchCalls[0].body, /code=the-code/)
  const { gmail } = await getWorkspaceConfig(WS)
  assert.equal(gmail.refreshToken, 'g-rt')
  assert.equal(gmail.fromEmail, 'owner@example.com')
  assert.equal(gmail.connected, true)
})

test('routes: start redirects to the provider with state for req.workspaceId', async () => {
  await seedReddit()
  await seedGmail()
  const reddit = await hit('/auth/reddit?__token=ignored', { workspaceId: WS })
  assert.ok(reddit.redirect.startsWith('https://www.reddit.com/api/v1/authorize?'))
  assert.equal(verifyOAuthState(stateFrom(reddit.redirect), { provider: 'reddit' }).workspaceId, WS)

  const gmail = await hit('/auth/gmail?__token=ignored', { workspaceId: WS })
  assert.ok(gmail.redirect.startsWith('https://accounts.google.com/o/oauth2/v2/auth?'))
  assert.equal(verifyOAuthState(stateFrom(gmail.redirect), { provider: 'gmail' }).workspaceId, WS)
})

test('routes: callbacks redirect to /api-config with connected or error', async () => {
  await seedReddit()
  await seedGmail()
  for (const provider of ['reddit', 'gmail']) {
    const state = createOAuthState(WS, { provider })
    const ok = await hit(`/auth/${provider}/callback?code=c&state=${encodeURIComponent(state)}`)
    assert.equal(ok.redirect, `http://localhost:5173/api-config?${provider}=connected`)

    const wrong = createOAuthState(WS, { provider: provider === 'reddit' ? 'gmail' : 'reddit' })
    const bad = await hit(`/auth/${provider}/callback?code=c&state=${encodeURIComponent(wrong)}`)
    const q = new URL(bad.redirect).searchParams
    assert.equal(q.get(provider), 'error')
    assert.match(q.get('message'), /Invalid or expired OAuth state/)

    const denied = await hit(`/auth/${provider}/callback?error=access_denied`)
    assert.equal(new URL(denied.redirect).searchParams.get(provider), 'error')
  }
})

test('routes: setup endpoints still return redirect URIs', async () => {
  const gmail = await hit('/auth/gmail/setup', { workspaceId: WS })
  assert.equal(gmail.json.ok, true)
  assert.match(gmail.json.redirectUri, /\/api\/auth\/gmail\/callback$/)
  const reddit = await hit('/auth/reddit/setup', { workspaceId: WS })
  assert.equal(reddit.json.ok, true)
  assert.match(reddit.json.redirectUri, /\/api\/auth\/reddit\/callback$/)
})

test('production without OAUTH_STATE_SECRET or ENCRYPTION_KEY refuses to start a connect', async () => {
  await seedReddit()
  await seedGmail()
  delete process.env.OAUTH_STATE_SECRET
  delete process.env.ENCRYPTION_KEY
  process.env.NODE_ENV = 'production'
  process.env.REDDIT_CLIENT_SECRET = 'would-have-been-the-old-fallback'
  process.env.GMAIL_CLIENT_SECRET = 'would-have-been-the-old-fallback'
  await assert.rejects(startRedditAuth(WS), /must be set in production/)
  await assert.rejects(startGmailAuth(WS), /must be set in production/)
})

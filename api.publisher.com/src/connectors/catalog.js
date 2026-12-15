/**
 * Integration catalog for the Connect screen (GET /api/connect/channels).
 *
 * Every integration the app supports, with its group, how it connects and plain help copy.
 * Help wording comes from the Setup Guide (web pages/GuidePage.jsx) and the API Config page.
 * Statuses for paste-token and guided entries are derived from the workspace ApiConfig with
 * the same readiness checks the /connections/:platform/test routes use. Only booleans and
 * non-secret labels leave this module; never a secret, token or key value.
 */
import { isMetaConfigured, isQuoraConfigured, isPinterestConfigured, isThreadsConfigured } from '../lib/platforms.js'
import { resolveRedditCredentials } from '../lib/redditSetup.js'

export const GROUPS = {
  social: 'Social',
  email: 'Email and Google',
  marketplace: 'Marketplace',
  guided: 'Guided',
}

const META_APP = 'https://developers.facebook.com/apps'

/** Help copy per integration id. */
export const HELP = {
  tiktok: {
    needs: ['A TikTok account you can sign in to'],
    steps: [
      'Click Connect.',
      'Sign in to TikTok on its own page and allow access.',
      'You come back here and TikTok shows as Connected.',
    ],
    unlocks: 'Post videos and photos to TikTok from Compose and the scheduler.',
  },
  youtube: {
    needs: ['A Google account with a YouTube channel'],
    steps: [
      'Click Connect.',
      'Sign in with Google and allow YouTube upload access.',
      'You come back here and YouTube shows as Connected.',
    ],
    unlocks: 'Upload videos and Shorts to YouTube from Compose and the scheduler.',
  },
  x: {
    needs: ['An X (Twitter) account you can sign in to'],
    steps: [
      'Click Connect.',
      'Sign in to X on its own page and allow access.',
      'You come back here and X shows as Connected.',
    ],
    unlocks: 'Post updates to X from Compose and the scheduler.',
  },
  linkedin: {
    needs: ['A LinkedIn account', 'A Company Page only if you post as a company (optional)'],
    steps: [
      'Click Connect.',
      'Sign in to LinkedIn and allow posting.',
      'You come back to the app and LinkedIn is ready to publish.',
    ],
    docUrl: 'https://www.linkedin.com/developers/apps',
    docLabel: 'LinkedIn Developers',
    unlocks: 'Share posts to your LinkedIn profile (or company page with an Org URN).',
    note: 'Using your own LinkedIn app? Create it, request "Share on LinkedIn" and "Sign In with LinkedIn", then add its Client ID and Secret in API Config.',
  },
  reddit: {
    needs: ['A Reddit account', 'The subreddit you post to (no r/ prefix)'],
    steps: [
      'Enter your subreddit in the form on this card and save it.',
      'Click Connect.',
      'Sign in to Reddit and allow access.',
      'Run a test post later from Compose to confirm.',
    ],
    docUrl: 'https://www.reddit.com/prefs/apps',
    docLabel: 'Reddit Apps',
    unlocks: 'Self-posts to your subreddit from Compose and the scheduler.',
    note: 'Keep posts informational. Reddit removes promotional or spammy self-posts.',
  },
  gmail: {
    needs: ['A Google account with Gmail'],
    steps: [
      'Click Connect.',
      'Pick your Google account and allow Gmail, Calendar and Sheets access.',
      'You come back to the app and Mail Box can send from your Gmail.',
    ],
    docUrl: 'https://console.cloud.google.com/apis/credentials',
    docLabel: 'Google Cloud Console',
    unlocks: 'Bulk send Mail Box campaigns from your Gmail.',
    note: 'Open tracking needs a public API URL (API_PUBLIC_URL on the server). SMTP in the server settings also works for sending.',
  },
  google: {
    needs: ['Gmail connected with Google (same sign-in)'],
    steps: [
      'Connect Gmail with Google. The same consent grants Calendar and Sheets.',
      'Open Mail Box, Meetings, to save your booking link and sync events.',
      'Import a Google Sheet as a lead source in Mail Box, Campaigns.',
    ],
    unlocks: 'Calendar invites with Meet links, booking sync, and Sheets lead import with status write-back.',
  },
  facebook: {
    needs: ['Meta App ID', 'App Secret', 'Page Access Token'],
    steps: [
      'Create an app at developers.facebook.com (type: Business).',
      'Add the "Facebook Login" and "Pages" products.',
      'In Graph API Explorer, select your Page and generate a Page Access Token with pages_manage_posts and pages_read_engagement.',
      'Paste App ID, App Secret and the Page Token in the form on this card, then Test connection.',
    ],
    docUrl: META_APP,
    docLabel: 'Meta for Developers',
    unlocks: 'Post to your Facebook Page.',
    note: 'Facebook and Instagram share the same Meta app and Page token.',
  },
  instagram: {
    needs: ['Meta App ID', 'App Secret', 'Page Access Token', 'Instagram Business or Creator account'],
    steps: [
      'Link your Instagram Business or Creator account to your Facebook Page.',
      'Create a Meta app (type: Business) and add the "Facebook Login" and "Pages" products.',
      'In Graph API Explorer, generate a Page Access Token for that Page.',
      'Paste App ID, App Secret and the Page Token in the form on this card, then Test connection.',
    ],
    docUrl: META_APP,
    docLabel: 'Meta for Developers',
    unlocks: 'Post photos to Instagram.',
    note: 'Instagram publishing requires a Business or Creator account linked to your Facebook Page.',
  },
  threads: {
    needs: ['Threads access token', 'Threads user ID'],
    steps: [
      'Create a Meta app and add the "Threads API" use case.',
      'Generate a Threads access token with threads_basic and threads_content_publish.',
      'Paste the token in the form on this card and click Test connection. It reports your Threads user ID.',
      'Save and you are ready to publish text posts.',
    ],
    docUrl: 'https://developers.facebook.com/docs/threads',
    docLabel: 'Meta Threads API',
    unlocks: 'Publish text posts to Threads.',
  },
  pinterest: {
    needs: ['Pinterest access token', 'Board ID'],
    steps: [
      'Create an app and generate an access token with boards:read, pins:read and pins:write scopes.',
      'Open the board you want to publish to. The Board ID is the long number in its URL.',
      'Paste the token and Board ID in the form on this card, then Test connection.',
    ],
    docUrl: 'https://developers.pinterest.com/apps/',
    docLabel: 'Pinterest Developers',
    unlocks: 'Pin images to your board.',
    note: 'Pins require an image. Attach one in the composer before publishing.',
  },
  quora: {
    needs: ['Your Quora profile URL'],
    steps: [
      'Paste your quora.com profile URL in the form on this card.',
      'Click Test connection to save it.',
      'When you publish, the app copies an expertise-style answer for you to paste on Quora.',
    ],
    docUrl: 'https://www.quora.com/',
    docLabel: 'Quora',
    unlocks: 'Guided, informational answers (Quora has no public write API).',
    note: 'Avoid promotional language. You paste each answer yourself.',
  },
  'linkedin-export': {
    needs: ['Chrome, Edge or Brave', 'The extensions/linkedin-export folder from this project'],
    steps: [
      'Open chrome://extensions (or the Edge or Brave equivalent) and turn on Developer mode.',
      'Click "Load unpacked" and select the extensions/linkedin-export folder.',
      'Open a LinkedIn profile or people search page you can already see while signed in.',
      'Click the extension, then "Scan page & download CSV", and upload that CSV in Mail Box, Campaigns, as a lead source.',
    ],
    unlocks: 'Turn LinkedIn pages you can see into a lead list for Mail Box.',
    note: 'Exports only what is visible on the current tab (name, headline, company, location, profile URL). It does not find hidden emails.',
  },
  whop: {
    needs: ['A Whop Account API key'],
    steps: [
      'Open your Whop dashboard and create an Account API key.',
      'Click Connect and paste the key (optional biz_ account id).',
      'Open Marketplace and sync a product to Whop.',
    ],
    unlocks: 'Push catalog products to Whop from Marketplace.',
  },
  etsy: {
    needs: ['Etsy shop', 'OAuth access token', 'App API key', 'Shop id', 'Taxonomy id'],
    steps: [
      'Create an Etsy app and get an access token for your shop.',
      'Click Connect and save token, app key, shop id and taxonomy id.',
      'Open Marketplace and sync a product (creates a draft download listing).',
    ],
    unlocks: 'Draft and update Etsy listings from Marketplace.',
  },
  gumroad: {
    needs: ['A Gumroad access token with edit_products'],
    steps: [
      'Generate an access token in your Gumroad application settings.',
      'Click Connect and paste the token.',
      'Open Marketplace and sync a product.',
    ],
    unlocks: 'Create and update Gumroad products from Marketplace.',
  },
  ebay: {
    needs: [
      'eBay seller account opted into business policies',
      'User OAuth token',
      'Payment, return and fulfillment policy ids',
      'Inventory location key',
    ],
    steps: [
      'Set up business policies and an inventory location in eBay Seller Hub.',
      'Click Connect and save your OAuth token plus policy and location ids.',
      'Open Marketplace and sync a product (publishes when status is Active).',
    ],
    unlocks: 'Create eBay inventory items and offers from Marketplace.',
  },
  shopify: {
    needs: ['Shopify store', 'Admin API access token', 'Shop domain'],
    steps: [
      'Create a custom app in Shopify Admin and copy the Admin API access token.',
      'Click Connect and paste the token plus your shop domain (my-shop.myshopify.com).',
      'Open Marketplace and sync a product to Shopify.',
    ],
    unlocks: 'Create and update Shopify products from Marketplace.',
  },
  woocommerce: {
    needs: ['WooCommerce store', 'REST API consumer key and secret', 'Store URL'],
    steps: [
      'In WooCommerce → Settings → Advanced → REST API, create a key with read/write.',
      'Click Connect and paste the consumer key, secret, and your store URL.',
      'Open Marketplace and sync a product to WooCommerce.',
    ],
    unlocks: 'Create and update WooCommerce products from Marketplace.',
  },
}

/** Descriptions for marketplace store cards on Connect. */
const STORE_COPY = {
  whop: { label: 'Whop', description: 'Listings and products on Whop.' },
  etsy: { label: 'Etsy', description: 'Listings and orders on Etsy.' },
  gumroad: { label: 'Gumroad', description: 'Digital products on Gumroad.' },
  ebay: { label: 'eBay', description: 'Inventory and offers on eBay.' },
  shopify: { label: 'Shopify', description: 'Products and catalog on Shopify.' },
  woocommerce: { label: 'WooCommerce', description: 'Products on your WooCommerce store.' },
}

/**
 * Map listStores() rows into Connect channel cards (group Marketplace).
 * Status and fields only; never secrets.
 */
export function storeChannels(stores) {
  return (stores || []).map((s) => {
    const copy = STORE_COPY[s.id] || { label: s.label || s.id, description: '' }
    return {
      id: s.id,
      label: copy.label,
      description: copy.description,
      via: 'store',
      feature: 'compose',
      available: true,
      countsTowardLimit: false,
      status: s.connected ? 'connected' : 'not_connected',
      accounts: s.connected && s.accountLabel ? [{ id: s.accountId || s.id, displayName: s.accountLabel }] : [],
      group: GROUPS.marketplace,
      method: 'store',
      fields: s.fields || [],
      help: HELP[s.id] || null,
    }
  })
}

/** Group and method for the adapter-backed (one-click) channels. */
export function adapterMeta(adapter) {
  const group = adapter.id === 'gmail' ? GROUPS.email : GROUPS.social
  const out = { group, method: 'oneclick', help: HELP[adapter.id] || null }
  // Reddit OAuth needs a subreddit saved first (lib/redditOAuth.js), so the card shows that field.
  if (adapter.id === 'reddit') out.configSection = 'reddit'
  return out
}

/**
 * Native OAuth needs an app id (and for Reddit a secret and subreddit) on the server or in
 * this workspace before Connect can start. Returns a boolean only.
 */
export function nativeAppReady(id, config) {
  if (id === 'linkedin') return Boolean(config.linkedin?.clientId?.trim())
  if (id === 'gmail') return Boolean(config.gmail?.clientId?.trim())
  if (id === 'reddit') {
    const creds = resolveRedditCredentials(config)
    return Boolean(creds.clientId && creds.clientSecret && creds.subreddit)
  }
  return true
}

function partialStatus(ready, anySaved) {
  if (ready) return 'connected'
  return anySaved ? 'incomplete' : 'not_connected'
}

function metaStatus(config) {
  const m = config.meta || {}
  return partialStatus(isMetaConfigured(m), Boolean(m.appId?.trim() || m.appSecret?.trim() || m.pageToken?.trim()))
}

/** Integrations that are not adapters today (paste-token, guided, or via another connection). */
const CONFIG_ENTRIES = [
  {
    id: 'facebook',
    label: 'Facebook',
    description: 'Post to your Facebook Page.',
    group: GROUPS.social,
    method: 'token',
    configSection: 'meta',
    status: metaStatus,
  },
  {
    id: 'instagram',
    label: 'Instagram',
    description: 'Post photos to Instagram.',
    group: GROUPS.social,
    method: 'token',
    configSection: 'meta',
    status: metaStatus,
  },
  {
    id: 'threads',
    label: 'Threads',
    description: 'Publish text posts to Threads.',
    group: GROUPS.social,
    method: 'token',
    configSection: 'threads',
    status: (c) =>
      partialStatus(isThreadsConfigured(c.threads), Boolean(c.threads?.accessToken?.trim() || c.threads?.userId?.trim())),
  },
  {
    id: 'pinterest',
    label: 'Pinterest',
    description: 'Pin images to your boards.',
    group: GROUPS.social,
    method: 'token',
    configSection: 'pinterest',
    status: (c) =>
      partialStatus(
        isPinterestConfigured(c.pinterest),
        Boolean(c.pinterest?.accessToken?.trim() || c.pinterest?.boardId?.trim()),
      ),
  },
  {
    id: 'google',
    label: 'Google Calendar and Sheets',
    description: 'Meet invites, booking sync and Sheets lead write-back.',
    group: GROUPS.email,
    method: 'oneclick',
    connectVia: 'gmail',
    feature: 'email',
    status: (c) => (c.gmail?.refreshToken?.trim() ? 'connected' : 'not_connected'),
  },
  {
    id: 'quora',
    label: 'Quora',
    description: 'Guided answers you paste on Quora.',
    group: GROUPS.guided,
    method: 'guided',
    configSection: 'quora',
    status: (c) => (isQuoraConfigured(c.quora) ? 'connected' : 'not_connected'),
  },
  {
    id: 'linkedin-export',
    label: 'LinkedIn contact export',
    description: 'Browser extension that saves visible LinkedIn contacts as a CSV.',
    group: GROUPS.guided,
    method: 'guided',
    status: () => 'not_applicable',
  },
]

/** Catalog entries for ids not already listed by an adapter. */
export function configChannels(config, listedIds) {
  return CONFIG_ENTRIES.filter((e) => !listedIds.has(e.id)).map((e) => ({
    id: e.id,
    label: e.label,
    description: e.description,
    via: e.connectVia ? 'native' : e.method === 'guided' ? 'guide' : 'config',
    feature: e.feature || (e.method === 'guided' && !e.configSection ? 'guide' : 'compose'),
    available: true,
    countsTowardLimit: false,
    status: e.status(config),
    accounts: [],
    group: e.group,
    method: e.method,
    ...(e.configSection ? { configSection: e.configSection } : {}),
    ...(e.connectVia ? { connectVia: e.connectVia } : {}),
    help: HELP[e.id] || null,
  }))
}

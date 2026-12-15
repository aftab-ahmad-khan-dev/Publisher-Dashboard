/**
 * Per-store credential fields shown in the Marketplace UI and validated on save.
 * `secret: true` fields are encrypted in ChannelConnection.secretData.
 * Non-secret extras (policies, taxonomy) live in ChannelConnection.metadata.
 */
export const STORE_CREDENTIAL_FIELDS = {
  whop: [
    { key: 'apiKey', label: 'API key', secret: true, required: true, placeholder: 'Paste Whop Account API key' },
    { key: 'accountId', label: 'Account id (optional)', secret: false, required: false, placeholder: 'biz_…' },
    { key: 'accountLabel', label: 'Label (optional)', secret: false, required: false, placeholder: 'My Whop shop' },
  ],
  etsy: [
    { key: 'apiKey', label: 'OAuth access token', secret: true, required: true, placeholder: 'Etsy access token' },
    { key: 'appKey', label: 'App API key (x-api-key)', secret: true, required: true, placeholder: 'Etsy app keystring' },
    { key: 'accountId', label: 'Shop id', secret: false, required: true, placeholder: 'Numeric shop id' },
    { key: 'taxonomyId', label: 'Default taxonomy id', secret: false, required: true, placeholder: 'e.g. 69150467' },
    { key: 'accountLabel', label: 'Label (optional)', secret: false, required: false, placeholder: 'My Etsy shop' },
  ],
  gumroad: [
    { key: 'apiKey', label: 'Access token', secret: true, required: true, placeholder: 'Gumroad access token' },
    { key: 'accountLabel', label: 'Label (optional)', secret: false, required: false, placeholder: 'My Gumroad' },
  ],
  ebay: [
    { key: 'apiKey', label: 'User OAuth token', secret: true, required: true, placeholder: 'eBay user access token' },
    { key: 'marketplaceId', label: 'Marketplace id', secret: false, required: true, placeholder: 'EBAY_US' },
    { key: 'categoryId', label: 'Category id', secret: false, required: true, placeholder: 'eBay category id' },
    { key: 'paymentPolicyId', label: 'Payment policy id', secret: false, required: true, placeholder: 'Business policy id' },
    { key: 'returnPolicyId', label: 'Return policy id', secret: false, required: true, placeholder: 'Business policy id' },
    { key: 'fulfillmentPolicyId', label: 'Fulfillment policy id', secret: false, required: true, placeholder: 'Business policy id' },
    {
      key: 'merchantLocationKey',
      label: 'Inventory location key',
      secret: false,
      required: true,
      placeholder: 'Your merchantLocationKey',
    },
    { key: 'accountLabel', label: 'Label (optional)', secret: false, required: false, placeholder: 'My eBay store' },
  ],
  shopify: [
    {
      key: 'apiKey',
      label: 'Admin API access token',
      secret: true,
      required: true,
      placeholder: 'shpat_…',
    },
    {
      key: 'accountId',
      label: 'Shop domain',
      secret: false,
      required: true,
      placeholder: 'my-shop.myshopify.com',
    },
    { key: 'accountLabel', label: 'Label (optional)', secret: false, required: false, placeholder: 'My Shopify store' },
  ],
  woocommerce: [
    {
      key: 'apiKey',
      label: 'Consumer key',
      secret: true,
      required: true,
      placeholder: 'ck_…',
    },
    {
      key: 'consumerSecret',
      label: 'Consumer secret',
      secret: true,
      required: true,
      placeholder: 'cs_…',
    },
    {
      key: 'accountId',
      label: 'Store URL',
      secret: false,
      required: true,
      placeholder: 'https://mystore.com',
    },
    { key: 'accountLabel', label: 'Label (optional)', secret: false, required: false, placeholder: 'My Woo store' },
  ],
}

export function credentialFieldsFor(store) {
  return STORE_CREDENTIAL_FIELDS[store] || null
}

/**
 * Validate and split body into { apiKey, accountId, accountLabel, secrets, metadata }.
 * secrets go into the encrypted blob; metadata is plain on the connection row.
 */
export function parseCredentialBody(store, body) {
  const fields = credentialFieldsFor(store)
  if (!fields) return { ok: false, error: 'Unknown store.' }

  const secrets = {}
  const metadata = {}
  let accountId = ''
  let accountLabel = ''
  let apiKey = ''

  for (const field of fields) {
    const raw = body?.[field.key]
    const value = typeof raw === 'string' ? raw.trim() : raw == null ? '' : String(raw).trim()
    if (field.required && !value) {
      return { ok: false, error: `${field.label} is required.` }
    }
    if (!value) continue
    if (value.length > 2048) return { ok: false, error: `${field.label} is too long.` }

    if (field.key === 'apiKey') {
      apiKey = value
      secrets.apiKey = value
    } else if (field.key === 'accountId') {
      accountId = value
    } else if (field.key === 'accountLabel') {
      accountLabel = value
    } else if (field.secret) {
      secrets[field.key] = value
    } else {
      metadata[field.key] = value
    }
  }

  if (!apiKey || apiKey.length < 8) return { ok: false, error: 'Paste a valid access token or API key.' }

  return {
    ok: true,
    value: {
      apiKey,
      accountId: accountId || `acct_${store}`,
      accountLabel,
      secrets,
      metadata,
    },
  }
}

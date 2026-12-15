import { getSettingRecord, setSetting, SETTING_KEYS } from './platformSettings.js'

export const MODULE_DEFS = Object.freeze([
  { id: 'compose', label: 'Compose', description: 'Create and publish posts' },
  { id: 'ai', label: 'AI Studio', description: 'Idea generation and AI copy' },
  { id: 'mail', label: 'Mail Box', description: 'Outreach campaigns and inbox' },
  { id: 'sales', label: 'Sales Tracker', description: 'Leads and pipeline' },
  { id: 'bulk', label: 'Bulk Upload', description: 'CSV and batch scheduling' },
  { id: 'drafts', label: 'Drafts', description: 'Saved draft posts' },
  { id: 'scheduled', label: 'Scheduled Posts', description: 'Publish queue' },
  { id: 'calendar', label: 'Calendar', description: 'Content calendar' },
  { id: 'connect', label: 'Connect', description: 'Channel connections' },
  { id: 'marketplace', label: 'Marketplace', description: 'Store listings' },
  { id: 'guide', label: 'Setup Guide', description: 'Onboarding guide' },
  { id: 'usage', label: 'Usage', description: 'Credits and usage' },
])

export const ROLE_DEFS = Object.freeze([
  {
    id: 'super_admin',
    label: 'Super Admin',
    description: 'Full platform access',
    permissions: ['*'],
  },
  {
    id: 'ops',
    label: 'Operations',
    description: 'Users, payments, subscriptions, banks',
    permissions: ['users', 'payments', 'subscriptions', 'banks', 'audit.read'],
  },
  {
    id: 'support',
    label: 'Support',
    description: 'Read users and payments, no bank edits',
    permissions: ['users.read', 'payments.read', 'subscriptions.read', 'audit.read'],
  },
  {
    id: 'billing',
    label: 'Billing',
    description: 'Receipts and bank details only',
    permissions: ['payments', 'banks', 'audit.read'],
  },
])

export const PERMISSION_DEFS = Object.freeze([
  { id: 'users', label: 'Manage users' },
  { id: 'users.read', label: 'View users' },
  { id: 'payments', label: 'Approve payments' },
  { id: 'payments.read', label: 'View payments' },
  { id: 'subscriptions', label: 'Manage subscriptions' },
  { id: 'subscriptions.read', label: 'View subscriptions' },
  { id: 'banks', label: 'Edit bank details' },
  { id: 'modules', label: 'Toggle modules' },
  { id: 'system', label: 'System settings' },
  { id: 'maintenance', label: 'Maintenance mode' },
  { id: 'audit.read', label: 'View audit log' },
  { id: '*', label: 'All permissions' },
])

const DEFAULT_MODULES = Object.fromEntries(MODULE_DEFS.map((m) => [m.id, true]))

const DEFAULT_SYSTEM = {
  platformName: 'Publisher Suite',
  supportEmail: 'support@publishersuite.com',
  billingEmail: '',
  publicUrl: '',
  timezone: 'Asia/Karachi',
  notes: '',
}

const DEFAULT_MAINTENANCE = {
  enabled: false,
  message: 'We are performing scheduled maintenance. Please check back shortly.',
  allowAdmin: true,
  estimatedEnd: '',
}

const DEFAULT_ROLES = {
  roles: ROLE_DEFS.map((r) => ({ ...r, permissions: [...r.permissions] })),
}

function asObject(value, fallback) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : fallback
}

export function defaultModules() {
  return { ...DEFAULT_MODULES }
}

export function normalizeModules(input) {
  const src = asObject(input, {})
  const out = { ...DEFAULT_MODULES }
  for (const m of MODULE_DEFS) {
    if (typeof src[m.id] === 'boolean') out[m.id] = src[m.id]
  }
  return out
}

export function normalizeSystem(input) {
  const src = asObject(input, {})
  return {
    platformName: String(src.platformName || DEFAULT_SYSTEM.platformName).slice(0, 80),
    supportEmail: String(src.supportEmail || '').trim().slice(0, 120),
    billingEmail: String(src.billingEmail || '').trim().slice(0, 120),
    publicUrl: String(src.publicUrl || '').trim().slice(0, 200),
    timezone: String(src.timezone || DEFAULT_SYSTEM.timezone).slice(0, 64),
    notes: String(src.notes || '').slice(0, 500),
  }
}

export function normalizeMaintenance(input) {
  const src = asObject(input, {})
  return {
    enabled: Boolean(src.enabled),
    message: String(src.message || DEFAULT_MAINTENANCE.message).slice(0, 400),
    allowAdmin: src.allowAdmin !== false,
    estimatedEnd: String(src.estimatedEnd || '').slice(0, 40),
  }
}

export function normalizeRoles(input) {
  const src = asObject(input, {})
  const list = Array.isArray(src.roles) ? src.roles : DEFAULT_ROLES.roles
  const allowed = new Set(PERMISSION_DEFS.map((p) => p.id))
  const roles = list.slice(0, 12).map((r, i) => {
    const base = ROLE_DEFS[i] || ROLE_DEFS[0]
    const perms = Array.isArray(r.permissions)
      ? r.permissions.filter((p) => allowed.has(p)).slice(0, 20)
      : [...base.permissions]
    return {
      id: String(r.id || base.id).slice(0, 40),
      label: String(r.label || base.label).slice(0, 60),
      description: String(r.description || base.description).slice(0, 160),
      permissions: perms.length ? perms : [...base.permissions],
    }
  })
  return { roles: roles.length ? roles : DEFAULT_ROLES.roles.map((r) => ({ ...r })) }
}

async function loadKey(key, normalize, defaults) {
  const record = await getSettingRecord(key)
  const value = record.exists ? normalize(record.value) : normalize(defaults)
  return {
    value,
    updatedAt: record.updatedAt || null,
    updatedBy: record.updatedBy || '',
    source: record.exists ? 'database' : 'default',
  }
}

export async function loadModules() {
  return loadKey(SETTING_KEYS.PLATFORM_MODULES, normalizeModules, DEFAULT_MODULES)
}

export async function saveModules(input, { actor = '' } = {}) {
  const value = normalizeModules(input)
  const enabled = Object.values(value).filter(Boolean).length
  const record = await setSetting(SETTING_KEYS.PLATFORM_MODULES, value, {
    actor,
    auditMeta: { enabled, total: MODULE_DEFS.length },
  })
  return { value, updatedAt: record.updatedAt, updatedBy: record.updatedBy }
}

export async function loadSystem() {
  return loadKey(SETTING_KEYS.PLATFORM_SYSTEM, normalizeSystem, DEFAULT_SYSTEM)
}

export async function saveSystem(input, { actor = '' } = {}) {
  const value = normalizeSystem(input)
  const record = await setSetting(SETTING_KEYS.PLATFORM_SYSTEM, value, {
    actor,
    auditMeta: { fields: Object.keys(value).length },
  })
  return { value, updatedAt: record.updatedAt, updatedBy: record.updatedBy }
}

export async function loadMaintenance() {
  return loadKey(SETTING_KEYS.PLATFORM_MAINTENANCE, normalizeMaintenance, DEFAULT_MAINTENANCE)
}

export async function saveMaintenance(input, { actor = '' } = {}) {
  const value = normalizeMaintenance(input)
  const record = await setSetting(SETTING_KEYS.PLATFORM_MAINTENANCE, value, {
    actor,
    auditMeta: { enabled: value.enabled },
  })
  return { value, updatedAt: record.updatedAt, updatedBy: record.updatedBy }
}

export async function loadRoles() {
  return loadKey(SETTING_KEYS.PLATFORM_ROLES, normalizeRoles, DEFAULT_ROLES)
}

export async function saveRoles(input, { actor = '' } = {}) {
  const value = normalizeRoles(input)
  const record = await setSetting(SETTING_KEYS.PLATFORM_ROLES, value, {
    actor,
    auditMeta: { roles: value.roles.length },
  })
  return { value, updatedAt: record.updatedAt, updatedBy: record.updatedBy }
}

/** Boolean-only integration readiness (never returns secrets). */
export function integrationStatus() {
  const has = (k) => Boolean(String(process.env[k] || '').trim())
  return [
    { id: 'linkedin', label: 'LinkedIn', configured: has('LINKEDIN_CLIENT_ID') && has('LINKEDIN_CLIENT_SECRET') },
    { id: 'meta', label: 'Meta (Facebook / Instagram)', configured: has('META_APP_ID') || has('FACEBOOK_APP_ID') },
    { id: 'reddit', label: 'Reddit', configured: has('REDDIT_CLIENT_ID') && has('REDDIT_CLIENT_SECRET') },
    { id: 'pinterest', label: 'Pinterest', configured: has('PINTEREST_APP_ID') || has('PINTEREST_CLIENT_ID') },
    { id: 'threads', label: 'Threads', configured: has('THREADS_APP_ID') || has('META_APP_ID') },
    { id: 'gmail', label: 'Gmail', configured: has('GOOGLE_CLIENT_ID') && has('GOOGLE_CLIENT_SECRET') },
    { id: 'zernio', label: 'Zernio connect', configured: has('ZERNIO_API_KEY') || has('ZERNIO_WEBHOOK_SECRET') },
    { id: 'cloudinary', label: 'Cloudinary media', configured: has('CLOUDINARY_CLOUD_NAME') && has('CLOUDINARY_API_KEY') },
    { id: 'clerk', label: 'Clerk auth', configured: has('CLERK_SECRET_KEY') },
    { id: 'mongo', label: 'MongoDB', configured: has('DATABASE_URL') || has('MONGODB_URI') || has('MONGO_URI') },
  ]
}

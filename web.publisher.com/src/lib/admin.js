import { NAV_ITEMS, NAV_GROUPS } from './constants'
import { effectivePlan, planAllowsFeature, PATH_FEATURE } from './plans'
import { isAdminSession } from './adminSession'

export const PLATFORM_ADMIN_EMAIL = 'aftabahmadkhan.dev@gmail.com'

export function isPlatformAdmin(email) {
  return String(email || '').toLowerCase() === PLATFORM_ADMIN_EMAIL.toLowerCase()
}

/** Password session OR platform-admin email. */
export function hasAdminAccess(email) {
  return isAdminSession() || isPlatformAdmin(email)
}

/** @deprecated Prefer ADMIN_NAV_ITEMS */
export const ADMIN_NAV_ITEM = {
  path: '/admin/users',
  label: 'Users',
  icon: 'users',
  description: 'Payments, bank details, audit log',
  adminOnly: true,
}

/** Flat list used by workspace search (legacy). */
export const ADMIN_NAV_ITEMS = [
  {
    path: '/admin/control-panel',
    label: 'Control Panel',
    icon: 'overview',
    description: 'Admin hub',
    adminOnly: true,
  },
  {
    path: '/admin/payments',
    label: 'Payments',
    icon: 'billing',
    description: 'Review payment proofs',
    adminOnly: true,
  },
  {
    path: '/admin/users',
    label: 'Users',
    icon: 'users',
    description: 'Platform users',
    adminOnly: true,
  },
  {
    path: '/admin/subscriptions',
    label: 'Subscriptions',
    icon: 'billing',
    description: 'Plan activations',
    adminOnly: true,
  },
  {
    path: '/admin/bank-details',
    label: 'Bank details',
    icon: 'billing',
    description: 'Transfer destinations',
    adminOnly: true,
  },
  {
    path: '/admin/audit-log',
    label: 'Audit log',
    icon: 'guide',
    description: 'Admin activity',
    adminOnly: true,
  },
]

/** Design admin-01 sidebar groups for the dedicated Admin Panel. */
export const ADMIN_PANEL_NAV = [
  {
    id: 'core',
    label: 'Operations',
    items: [
      {
        path: '/admin/control-panel',
        label: 'Control Panel',
        icon: 'overview',
        description: 'Platform administration, configuration and operational management.',
        end: true,
      },
      {
        path: '/admin/users',
        label: 'Users',
        icon: 'users',
        description: 'Manage user accounts, roles, plans, access and activity.',
      },
      {
        path: '/admin/subscriptions',
        label: 'Subscriptions',
        icon: 'billing',
        description: 'Active plans, renewals, and cancellations.',
      },
      {
        path: '/admin/payments',
        label: 'Payments & Receipts',
        icon: 'billing',
        description: 'Review bank transfer proofs and activations.',
      },
      {
        path: '/admin/bank-details',
        label: 'Bank Details',
        icon: 'billing',
        description: 'Accounts shown to customers for transfer.',
      },
    ],
  },
  {
    id: 'config',
    label: 'Configuration',
    items: [
      {
        path: '/admin/modules',
        label: 'Module Management',
        icon: 'compose',
        description: 'Product surfaces',
      },
      {
        path: '/admin/plans',
        label: 'Plans & Pricing',
        icon: 'billing',
        description: 'Plan catalog',
      },
      {
        path: '/admin/ai-credits',
        label: 'AI & Credits',
        icon: 'aiStudio',
        description: 'Allowances and usage',
      },
      {
        path: '/admin/integrations',
        label: 'Integrations',
        icon: 'connect',
        description: 'Provider readiness',
      },
    ],
  },
  {
    id: 'security',
    label: 'Security',
    items: [
      {
        path: '/admin/roles',
        label: 'Roles & Permissions',
        icon: 'users',
        description: 'Access matrix',
      },
      {
        path: '/admin/audit-log',
        label: 'Audit Log',
        icon: 'guide',
        description: 'Activity trail',
      },
      {
        path: '/admin/system',
        label: 'System Settings',
        icon: 'guide',
        description: 'Platform defaults',
      },
      {
        path: '/admin/maintenance',
        label: 'Maintenance',
        icon: 'scheduled',
        description: 'Maintenance mode',
      },
    ],
  },
]

export const ADMIN_PANEL_FLAT = ADMIN_PANEL_NAV.flatMap((g) => g.items)

function withLockFlags(items, email, subscription) {
  const plan = effectivePlan(subscription, email)
  return items.map((item) => {
    const feature = PATH_FEATURE[item.path] || (item.path.startsWith('/admin/') ? 'admin' : null)
    const locked = feature ? !planAllowsFeature(plan, feature, email) : false
    return { ...item, locked }
  })
}

/** Workspace nav only - Admin Panel is a separate app at /admin-login. */
export function getNavItems(email, subscription) {
  return withLockFlags(NAV_ITEMS, email, subscription)
}

export function getNavGroups(email, subscription) {
  return NAV_GROUPS.map((g) => ({
    ...g,
    items: withLockFlags([...g.items], email, subscription),
  }))
}

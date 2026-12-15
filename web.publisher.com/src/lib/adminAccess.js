/**
 * Admin Panel role → permission helpers.
 * Workspace (Clerk) users never inherit these; Admin Panel uses session roleId.
 */

import { ROLE_DEFS } from './adminRolesCatalog'

/** Path or CTA → required permission (read allowed for *.read). */
export const ADMIN_PATH_PERM = {
  '/admin/control-panel': 'control_panel',
  '/admin/users': 'users.read',
  '/admin/subscriptions': 'subscriptions.read',
  '/admin/payments': 'payments.read',
  '/admin/bank-details': 'banks',
  '/admin/modules': 'modules',
  '/admin/plans': 'system',
  '/admin/ai-credits': 'system',
  '/admin/integrations': 'system',
  '/admin/roles': 'system',
  '/admin/audit-log': 'audit.read',
  '/admin/system': 'system',
  '/admin/maintenance': 'maintenance',
}

export const ADMIN_CTA_PERM = {
  add_user: 'users',
  verify_receipt: 'payments',
  activate_plan: 'subscriptions',
  add_bank: 'banks',
  configure_module: 'modules',
  system_settings: 'system',
  manage_modules: 'modules',
  maintenance: 'maintenance',
  view_audit: 'audit.read',
  approve_payment: 'payments',
  reject_payment: 'payments',
  cancel_subscription: 'subscriptions',
}

export function permissionsForRoleId(roleId, rolesList) {
  const list = Array.isArray(rolesList) && rolesList.length ? rolesList : ROLE_DEFS
  const role = list.find((r) => r.id === roleId) || list.find((r) => r.id === 'super_admin') || ROLE_DEFS[0]
  return Array.isArray(role?.permissions) ? role.permissions : ['*']
}

/** True if the permission set covers `need`. Write implies read. */
export function canPermission(perms, need) {
  if (!need) return true
  const set = Array.isArray(perms) ? perms : []
  if (set.includes('*')) return true
  if (set.includes(need)) return true
  if (need === 'control_panel') {
    return (
      set.includes('users') ||
      set.includes('users.read') ||
      set.includes('payments') ||
      set.includes('payments.read') ||
      set.includes('subscriptions') ||
      set.includes('subscriptions.read') ||
      set.includes('banks') ||
      set.includes('audit.read') ||
      set.includes('modules') ||
      set.includes('system')
    )
  }
  if (need.endsWith('.read')) {
    const write = need.slice(0, -5)
    if (set.includes(write)) return true
  }
  return false
}

export function canPath(perms, path) {
  const base = String(path || '').split('?')[0]
  const need = ADMIN_PATH_PERM[base]
  return canPermission(perms, need)
}

export function canCta(perms, ctaId) {
  return canPermission(perms, ADMIN_CTA_PERM[ctaId])
}

export function filterAdminNav(nav, perms) {
  return (nav || [])
    .map((group) => ({
      ...group,
      items: (group.items || []).filter((item) => canPath(perms, item.path)),
    }))
    .filter((g) => g.items.length > 0)
}

export function filterAdminFlat(items, perms) {
  return (items || []).filter((item) => canPath(perms, item.path))
}

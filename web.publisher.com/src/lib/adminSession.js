/** Local admin panel session (username/password). For now: admin / 123 → Super Admin. */

const STORAGE_KEY = 'publisher.admin.session.v1'
const ADMIN_USER = 'admin'
const ADMIN_PASS = '123'
const DEFAULT_ROLE_ID = 'super_admin'
const DEFAULT_ROLE_LABEL = 'Super Admin'

export function loginAdmin(username, password, roleId = DEFAULT_ROLE_ID) {
  const u = String(username || '').trim()
  const p = String(password || '')
  if (u !== ADMIN_USER || p !== ADMIN_PASS) return { ok: false, error: 'Invalid username or password' }
  const session = {
    user: ADMIN_USER,
    roleId: String(roleId || DEFAULT_ROLE_ID),
    role: DEFAULT_ROLE_LABEL,
    at: Date.now(),
  }
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  } catch {
    return { ok: false, error: 'Could not start admin session' }
  }
  return { ok: true, session }
}

export function logoutAdmin() {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    /* ignore */
  }
}

export function getAdminSession() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.user) return null
    return parsed
  } catch {
    return null
  }
}

export function isAdminSession() {
  return Boolean(getAdminSession()?.user)
}

export function adminDisplayName() {
  const s = getAdminSession()
  if (!s) return 'Admin'
  return s.user === 'admin' ? 'Admin' : String(s.user)
}

export function adminRoleId() {
  return getAdminSession()?.roleId || DEFAULT_ROLE_ID
}

export function adminRoleLabel() {
  return getAdminSession()?.role || DEFAULT_ROLE_LABEL
}

/** Switch Admin Panel role without re-login (used by Roles page / testing). */
export function setAdminRole(roleId, roleLabel) {
  const s = getAdminSession()
  if (!s) return false
  const next = {
    ...s,
    roleId: String(roleId || DEFAULT_ROLE_ID),
    role: String(roleLabel || DEFAULT_ROLE_LABEL),
  }
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    return true
  } catch {
    return false
  }
}

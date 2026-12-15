import { useEffect, useMemo, useState } from 'react'
import { fetchAdminRoles } from '../../lib/adminApi'
import { adminRoleId } from '../../lib/adminSession'
import {
  canCta,
  canPath,
  canPermission,
  filterAdminFlat,
  filterAdminNav,
  permissionsForRoleId,
} from '../../lib/adminAccess'
import { ROLE_DEFS } from '../../lib/adminRolesCatalog'

/** Live role matrix + session roleId → permission helpers for Admin Panel UI. */
export default function useAdminAccess() {
  const roleId = adminRoleId()
  const [roles, setRoles] = useState(ROLE_DEFS)

  useEffect(() => {
    let cancelled = false
    fetchAdminRoles()
      .then((res) => {
        if (cancelled) return
        if (res.value?.roles?.length) setRoles(res.value.roles)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const permissions = useMemo(() => permissionsForRoleId(roleId, roles), [roleId, roles])

  return useMemo(
    () => ({
      roleId,
      roles,
      permissions,
      can: (need) => canPermission(permissions, need),
      canPath: (path) => canPath(permissions, path),
      canCta: (ctaId) => canCta(permissions, ctaId),
      filterNav: (nav) => filterAdminNav(nav, permissions),
      filterFlat: (items) => filterAdminFlat(items, permissions),
    }),
    [roleId, roles, permissions],
  )
}

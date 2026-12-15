import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { isAdminSession } from '../lib/adminSession'
import useAdminAccess from '../components/admin/useAdminAccess'

/** Separate Admin Panel gate. Session from /admin-login (admin / 123). */
export default function AdminRoute() {
  const location = useLocation()
  const access = useAdminAccess()

  if (!isAdminSession()) {
    return <Navigate to="/admin-login" state={{ from: location }} replace />
  }

  const path = location.pathname
  if (path.startsWith('/admin/') && path !== '/admin' && !access.canPath(path)) {
    return <Navigate to="/admin/control-panel" replace />
  }

  return <Outlet />
}

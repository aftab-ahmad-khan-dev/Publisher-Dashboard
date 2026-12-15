import { Navigate, useSearchParams } from 'react-router-dom'

/** Legacy tabbed admin entry. Redirects to split Platform Admin routes. */
export default function AdminUsersPage() {
  const [params] = useSearchParams()
  const tab = String(params.get('tab') || '').toLowerCase()
  const map = {
    payments: '/admin/payments',
    banks: '/admin/bank-details',
    bank: '/admin/bank-details',
    subscriptions: '/admin/subscriptions',
    users: '/admin/users',
    audit: '/admin/audit-log',
  }
  return <Navigate to={map[tab] || '/admin/payments'} replace />
}

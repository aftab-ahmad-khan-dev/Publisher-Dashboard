import { NavLink } from 'react-router-dom'

const TABS = [
  { to: '/admin/payments', label: 'Payments', end: true },
  { to: '/admin/subscriptions', label: 'Subscriptions' },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/bank-details', label: 'Bank Details' },
  { to: '/admin/audit-log', label: 'Audit Log' },
  { to: '/admin/control-panel', label: 'Control Panel' },
]

/** Horizontal admin section tabs (Design admin-05). */
export default function AdminSubNav() {
  return (
    <div className="saas-tabs mb-3 shrink-0 overflow-x-auto">
      {TABS.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          end={Boolean(t.end)}
          className={({ isActive }) => `saas-tab ${isActive ? 'saas-tab--active' : ''}`}
        >
          {t.label}
        </NavLink>
      ))}
    </div>
  )
}

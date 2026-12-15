/** Default admin roles (mirrors API ROLE_DEFS for offline gating). */

export const ROLE_DEFS = [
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
]

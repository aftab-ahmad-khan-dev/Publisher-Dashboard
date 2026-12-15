export const ACTION_LABELS = {
  'setting.update': 'Update setting',
}

export const TARGET_LABELS = {
  'billing.bankDetails': 'Bank details',
}

export const CATEGORY_TABS = [
  { id: 'all', label: 'All Logs' },
  { id: 'user', label: 'User Actions' },
  { id: 'admin', label: 'Admin Actions' },
  { id: 'system', label: 'System Events' },
  { id: 'security', label: 'Security Events' },
]

export function actionLabel(action) {
  return ACTION_LABELS[action] || String(action || 'Action').replace(/\./g, ' ')
}

export function targetLabel(target) {
  return TARGET_LABELS[target] || target || '-'
}

export function describeMeta(meta = {}) {
  const parts = []
  if (typeof meta.entries === 'number') {
    parts.push(`${meta.entries} ${meta.entries === 1 ? 'entry' : 'entries'}`)
  }
  if (Array.isArray(meta.ids) && meta.ids.length) parts.push(meta.ids.join(', '))
  return parts.join(' · ') || '-'
}

export function classify(entry) {
  const a = String(entry.action || '').toLowerCase()
  const t = String(entry.target || '').toLowerCase()
  if (a.includes('login') || a.includes('auth') || a.includes('security') || t.includes('security')) {
    return 'security'
  }
  if (a.includes('system') || a.startsWith('job.') || a.startsWith('cron.')) return 'system'
  if (a.startsWith('setting.') || a.startsWith('admin.') || t.startsWith('billing.')) return 'admin'
  if (a.startsWith('user.') || a.includes('signup') || a.includes('publish')) return 'user'
  return 'admin'
}

export function initials(actor) {
  const s = String(actor || '?').trim()
  if (s.includes('@')) {
    const name = s.split('@')[0] || '?'
    return name.slice(0, 2).toUpperCase()
  }
  const parts = s.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return s.slice(0, 2).toUpperCase() || '?'
}

export function displayName(actor) {
  const s = String(actor || '').trim()
  if (!s) return 'Unknown'
  if (s.includes('@')) {
    const local = s.split('@')[0]
    return local
      .split(/[._-]/)
      .filter(Boolean)
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
      .join(' ')
  }
  return s
}

export function refId(id) {
  return `AUD-${String(id || '').slice(-6).toUpperCase()}`
}

export function exportCsv(rows) {
  const header = ['id', 'createdAt', 'actor', 'action', 'target', 'category', 'details']
  const lines = [header.join(',')]
  for (const e of rows) {
    const cols = [
      e.id,
      e.createdAt || '',
      e.actor || '',
      e.action || '',
      e.target || '',
      classify(e),
      describeMeta(e.meta),
    ].map((v) => `"${String(v).replace(/"/g, '""')}"`)
    lines.push(cols.join(','))
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

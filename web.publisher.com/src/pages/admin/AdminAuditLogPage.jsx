import { useCallback, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import PageShell, { PageScroll, PageBody, KpiRow, KpiCard } from '../../components/PageShell'
import AuditLogPanel from '../../components/admin/AuditLogPanel'
import { NavGlyph } from '../../lib/navIcons'

export default function AdminAuditLogPage() {
  const [stats, setStats] = useState({ all: 0, user: 0, admin: 0, system: 0, security: 0 })

  const onStats = useCallback((next) => {
    setStats(next || { all: 0, user: 0, admin: 0, system: 0, security: 0 })
  }, [])

  return (
    <PageShell>
      <PageHeader
        eyebrow="Security"
        title="Audit Log"
        subtitle="Track and review important activities, changes, and administrative actions"
        icon={<NavGlyph name="guide" className="h-4 w-4" />}
      />
      <KpiRow className="design-kpi-row--5 mb-3 shrink-0">
        <KpiCard label="Total logs" value={stats.all} tone="accent" />
        <KpiCard label="User actions" value={stats.user} />
        <KpiCard label="Admin actions" value={stats.admin} tone="soft" />
        <KpiCard label="System events" value={stats.system} />
        <KpiCard label="Security events" value={stats.security} />
      </KpiRow>
      <PageBody className="flex min-h-0 flex-col">
        <PageScroll className="pb-6">
          <AuditLogPanel onStats={onStats} />
        </PageScroll>
      </PageBody>
    </PageShell>
  )
}

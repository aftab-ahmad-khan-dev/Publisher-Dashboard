import { useCallback, useEffect, useState } from 'react'
import { fetchBankSettings } from '../../lib/adminApi'
import PageHeader from '../../components/PageHeader'
import PageShell, { PageScroll, PageBody, KpiRow, KpiCard, ContentCard, SectionTitle } from '../../components/PageShell'
import BankDetailsEditor from '../../components/admin/BankDetailsEditor'
import { NavGlyph } from '../../lib/navIcons'

export default function AdminBankDetailsPage() {
  const [summary, setSummary] = useState({ count: 0, source: 'none', updatedAt: null })
  const [loading, setLoading] = useState(true)

  const loadSummary = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetchBankSettings()
      const banks = res.banks || []
      setSummary({
        count: banks.length,
        source: res.source || 'none',
        updatedAt: res.updatedAt || null,
      })
    } catch {
      setSummary({ count: 0, source: 'none', updatedAt: null })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadSummary()
  }, [loadSummary])

  const sourceLabel =
    summary.source === 'database' ? 'Database' : summary.source === 'env' ? 'Env fallback' : 'Not set'

  return (
    <PageShell>
      <PageHeader
        eyebrow="Operations"
        title="Bank Details"
        subtitle="Transfer destinations shown on Billing for plan activation"
        icon={<NavGlyph name="billing" className="h-4 w-4" />}
      />
      <KpiRow className="design-kpi-row--5 mb-3 shrink-0">
        <KpiCard label="Accounts listed" value={loading ? '…' : summary.count} tone="accent" />
        <KpiCard label="Source" value={loading ? '…' : sourceLabel} hint="Shown on Billing" />
        <KpiCard label="Shown on" value="Billing" hint="Payment Methods tab" />
        <KpiCard label="Editable by" value="Admin" hint="Platform owner only" />
        <KpiCard label="Used for" value="Activation" hint="Manual payment proofs" tone="soft" />
      </KpiRow>
      <PageBody className="flex min-h-0 flex-col">
        <PageScroll className="pb-6">
          <ContentCard>
            <SectionTitle
              title="Bank accounts"
              description="Customers transfer to these accounts, then upload a receipt on Billing"
            />
            <div className="mt-3">
              <BankDetailsEditor onSaved={loadSummary} />
            </div>
          </ContentCard>
        </PageScroll>
      </PageBody>
    </PageShell>
  )
}

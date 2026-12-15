import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import PageShell, { PageScroll, ContentCard, SectionTitle } from '../components/PageShell'
import {
  BillingKpis,
  BillingUsageCard,
  BillingFeaturesCard,
  BillingBankMethodCard,
  BillingInvoicesTable,
  BillingPlanCards,
  BillingSettingsCard,
} from '../components/billing/BillingOverview'
import BillingPayPanel from '../components/billing/BillingPayPanel'
import { useAppData } from '../contexts/AppDataContext'
import { useAuth } from '../contexts/AuthContext'
import {
  fetchBillingBanks,
  fetchBillingPayments,
  submitBillingPayment,
  uploadBillingReceipt,
} from '../lib/backendApi'
import { compressImageFileForUpload } from '../lib/bulkParse'
import { PLAN_META } from '../lib/plans'
import { showToast } from '../lib/toast'
import { isPlatformAdmin } from '../lib/admin'
import { fetchAiCredits } from '../lib/aiApi'
import { getConnectionSummary } from '../lib/connections'
import { FOCUS_RING } from '../components/admin/adminUi'

const PLAN_ORDER = ['starter', 'growth', 'pro']
const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'usage', label: 'Plan & Usage' },
  { id: 'invoices', label: 'Invoices' },
  { id: 'methods', label: 'Payment Methods' },
  { id: 'settings', label: 'Billing Settings' },
]

export default function BillingPage() {
  const { user } = useAuth()
  const { subscription, refreshSubscription, drafts, published, queue, apiConfig } = useAppData()
  const [searchParams] = useSearchParams()
  const initialPlan = searchParams.get('plan')

  const [banks, setBanks] = useState([])
  const [banksLoaded, setBanksLoaded] = useState(false)
  const [payments, setPayments] = useState([])
  const [credits, setCredits] = useState(null)
  const [planRequested, setPlanRequested] = useState(
    PLAN_ORDER.includes(initialPlan) ? initialPlan : 'growth',
  )
  const [bankMethod, setBankMethod] = useState('ubl')
  const [note, setNote] = useState('')
  const [receiptPreview, setReceiptPreview] = useState('')
  const [receiptMediaId, setReceiptMediaId] = useState('')
  const [receiptUrl, setReceiptUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [thankYou, setThankYou] = useState(false)
  const [tab, setTab] = useState('overview')

  const isPlatformOwner = isPlatformAdmin(user?.email) || subscription?.isAdmin
  const selectedBank = useMemo(
    () => banks.find((b) => b.id === bankMethod) || banks[0],
    [banks, bankMethod],
  )
  const connected = useMemo(() => getConnectionSummary(apiConfig)?.connectedCount ?? 0, [apiConfig])
  const pendingMine = payments.filter((p) => p.status === 'pending').length
  const planId = subscription?.plan || 'none'
  const planName = PLAN_META[planId]?.name || 'No plan'

  const loadPayments = async () => {
    const paymentsRes = await fetchBillingPayments().catch(() => ({ payments: [] }))
    setPayments(paymentsRes.payments || [])
  }

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [banksRes, paymentsRes, creditsRes] = await Promise.all([
          fetchBillingBanks(),
          fetchBillingPayments().catch(() => ({ payments: [] })),
          fetchAiCredits().catch(() => null),
        ])
        if (cancelled) return
        setBanks(banksRes.banks || [])
        if (banksRes.banks?.[0] && !banksRes.banks.find((b) => b.id === bankMethod)) {
          setBankMethod(banksRes.banks[0].id)
        }
        setPayments(paymentsRes.payments || [])
        setCredits(creditsRes)
      } catch (err) {
        showToast(err.message || 'Could not load billing', 'error')
      } finally {
        if (!cancelled) setBanksLoaded(true)
      }
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const copyText = async (text) => {
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      showToast('Copied')
    } catch {
      showToast('Could not copy', 'error')
    }
  }

  const onReceiptFile = async (file) => {
    if (!file) return
    setUploading(true)
    try {
      const dataUrl = await compressImageFileForUpload(file)
      setReceiptPreview(dataUrl)
      const res = await uploadBillingReceipt(dataUrl)
      setReceiptMediaId(res.id || '')
      setReceiptUrl(res.url || '')
      showToast('Receipt uploaded')
    } catch (err) {
      showToast(err.message || 'Upload failed', 'error')
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async () => {
    if (isPlatformOwner) {
      showToast('Platform owner access is managed in Admin Panel')
      return
    }
    if (!receiptMediaId && !receiptUrl) {
      showToast('Upload a payment receipt first', 'error')
      return
    }
    setSubmitting(true)
    try {
      await submitBillingPayment({
        planRequested,
        bankMethod,
        receiptMediaId,
        receiptUrl,
        note,
      })
      setThankYou(true)
      await refreshSubscription?.()
      await loadPayments()
    } catch (err) {
      showToast(err.message || 'Submit failed', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <PageShell>
      <PageHeader
        title="Billing & Payments"
        subtitle="Plans, usage, bank transfer activation, and invoices"
      />
      <div className="saas-tabs mb-3 shrink-0 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`saas-tab ${tab === t.id ? 'saas-tab--active' : ''}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <PageScroll className="space-y-4 pb-8">
        {isPlatformOwner ? (
          <ContentCard className="border border-[#6d0808]/20 bg-[#6d0808]/[0.04]">
            <SectionTitle
              title="Platform owner"
              description="Workspace billing stays user-facing. Receipt review lives in Admin Panel."
              action={
                <Link to="/admin-login" className={`inline-flex items-center gap-1 text-xs font-bold text-[#6d0808] ${FOCUS_RING}`}>
                  Open Admin Panel
                </Link>
              }
            />
          </ContentCard>
        ) : null}
        {tab === 'overview' ? (
          <>
            <BillingKpis
              planName={isPlatformOwner ? 'Pro' : planName}
              status={isPlatformOwner ? 'active' : subscription?.status}
              activatedAt={subscription?.activatedAt || subscription?.updatedAt}
              credits={credits}
              connected={connected}
              pending={pendingMine}
            />
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              <BillingUsageCard
                published={(published || []).length}
                drafts={(drafts || []).length}
                scheduled={(queue || []).length}
                connected={connected}
                credits={credits}
              />
              <BillingFeaturesCard planId={isPlatformOwner ? 'pro' : planId} onManage={() => setTab('usage')} />
            </div>
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              <BillingBankMethodCard banks={banks} onGoPay={() => setTab('methods')} />
              <ContentCard>
                <SectionTitle
                  title="Billing history"
                  description="Recent invoices"
                  action={
                    <button
                      type="button"
                      className={`text-xs font-semibold text-[#6d0808] ${FOCUS_RING}`}
                      onClick={() => setTab('invoices')}
                    >
                      View all
                    </button>
                  }
                />
                <BillingInvoicesTable payments={payments} compact />
              </ContentCard>
            </div>
            <BillingPlanCards
              currentPlan={planId}
              selected={planRequested}
              onSelect={(id) => {
                setPlanRequested(id)
                setTab('methods')
              }}
            />
            <BillingSettingsCard email={user?.email} />
          </>
        ) : null}

        {tab === 'usage' ? (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <BillingUsageCard
              published={(published || []).length}
              drafts={(drafts || []).length}
              scheduled={(queue || []).length}
              connected={connected}
              credits={credits}
            />
            <BillingFeaturesCard planId={planId} onManage={() => setTab('methods')} />
            <div className="lg:col-span-2">
              <BillingPlanCards
                currentPlan={planId}
                selected={planRequested}
                onSelect={(id) => {
                  setPlanRequested(id)
                  setTab('methods')
                }}
              />
            </div>
          </div>
        ) : null}

        {tab === 'invoices' ? (
          <ContentCard>
            <SectionTitle title="Invoices" description="Bank-transfer receipts and activations" />
            <BillingInvoicesTable payments={payments} />
          </ContentCard>
        ) : null}

        {tab === 'methods' ? (
          <BillingPayPanel
            planRequested={planRequested}
            onPlanChange={setPlanRequested}
            banks={banks}
            banksLoaded={banksLoaded}
            bankMethod={bankMethod}
            onBankChange={setBankMethod}
            selectedBank={selectedBank}
            onCopy={copyText}
            receiptPreview={receiptPreview}
            uploading={uploading}
            onReceiptFile={onReceiptFile}
            note={note}
            onNoteChange={setNote}
            submitting={submitting}
            onSubmit={handleSubmit}
          />
        ) : null}

        {tab === 'settings' ? <BillingSettingsCard email={user?.email} /> : null}
      </PageScroll>

      {thankYou ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4">
          <div className="max-w-md saas-content-card bg-[var(--bg-panel)] p-8 text-center">
            <h3 className="text-xl font-bold text-[#2D0000]">Thank you!</h3>
            <p className="mt-3 text-sm text-[#3a2424]">
              We received your receipt. A confirmation email is on the way. Once we activate your plan,
              you will get a welcome email and full access unlocks.
            </p>
            <button
              type="button"
              onClick={() => setThankYou(false)}
              className={`btn-primary mt-6 px-5 py-2 text-sm ${FOCUS_RING}`}
            >
              Got it
            </button>
          </div>
        </div>
      ) : null}
    </PageShell>
  )
}

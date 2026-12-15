import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import PageShell, {
  PageScroll,
  KpiRow,
  KpiCard,
  ContentCard,
  SectionTitle,
} from '../components/PageShell'
import { Skeleton } from '../components/Skeleton'
import CreditMeter from '../components/usage/CreditMeter'
import { ActionBreakdown, RecentActivity } from '../components/usage/UsageParts'
import { AiErrorState, BillingLink, Notice, PILL_SECONDARY, FOCUS_RING, formatNumber } from '../components/ai/aiUi'
import { TOPUP_PACKS, fetchAiCredits, fetchAiUsage } from '../lib/aiApi'
import { isPlatformAdmin } from '../lib/admin'
import { useAuth } from '../contexts/AuthContext'

function LoadingState() {
  const block = 'animate-pulse !bg-[#eeead7]'
  return (
    <div className="space-y-4" role="status" aria-label="Loading usage">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className={`h-24 ${block}`} />
        ))}
      </div>
      <Skeleton className={`h-40 w-full ${block}`} />
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        <Skeleton className={`h-48 ${block}`} />
        <Skeleton className={`h-48 ${block}`} />
      </div>
    </div>
  )
}

function alertLevel(credits, used, allowance) {
  if (credits?.alert === '100' || credits?.alert === '80') return credits.alert
  if (!allowance) return 'none'
  const pct = (used / allowance) * 100
  return pct >= 100 ? '100' : pct >= 80 ? '80' : 'none'
}

function TopUpNote() {
  return (
    <ContentCard>
      <SectionTitle title="Need more credits?" description="Top-ups last 12 months and use after monthly credits" />
      <ul className="mt-3 flex flex-wrap gap-2">
        {TOPUP_PACKS.map((p) => (
          <li
            key={p.credits}
            className="rounded-xl border border-[#757D6F]/20 bg-white/60 px-3 py-2 text-sm"
          >
            <strong className="text-[#2D0000]">{formatNumber(p.credits)} credits</strong>
            <span className="text-[#3a2424]"> for ${p.price}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4">
        <BillingLink>Go to Billing</BillingLink>
      </div>
    </ContentCard>
  )
}

export default function UsagePage() {
  const { user } = useAuth()
  const isOwner = isPlatformAdmin(user?.email)
  const [credits, setCredits] = useState(null)
  const [usage, setUsage] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('overview')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const [c, u] = await Promise.allSettled([fetchAiCredits(), fetchAiUsage(30)])
    if (c.status === 'fulfilled') setCredits(c.value)
    if (u.status === 'fulfilled') setUsage(u.value)
    if (c.status === 'rejected' && u.status === 'rejected') setError(u.reason || c.reason)
    else if (u.status === 'rejected') setError(u.reason)
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const used = usage?.used ?? credits?.used ?? 0
  const allowance = usage?.allowance ?? credits?.monthlyAllowance ?? 0
  const balance = credits?.balance ?? Math.max(0, allowance - used)
  const level = alertLevel(credits, used, allowance)
  const hasData = Boolean(credits || usage)

  return (
    <PageShell>
      <PageHeader
        title="Usage"
        subtitle="Credits, publishing totals, and recent AI activity"
        action={
          hasData ? (
            <button
              type="button"
              className={`${PILL_SECONDARY} !px-3.5 !py-1.5 text-xs`}
              onClick={load}
              disabled={loading}
            >
              {loading ? 'Refreshing…' : 'Refresh'}
            </button>
          ) : null
        }
      />

      <div className="saas-tabs mb-3 shrink-0">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'activity', label: 'Activity' },
          { id: 'topups', label: 'Top-ups' },
        ].map((t) => (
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

      <PageScroll className="space-y-4 pb-6">
        <div aria-live="polite">
          {level === '100' ? (
            <Notice
              tone="danger"
              role="alert"
              title="You have used all of this month's credits"
              action={<BillingLink>Get more credits</BillingLink>}
            >
              AI actions are paused until your credits reset or you add a top-up pack. Scheduled posts keep publishing.
            </Notice>
          ) : null}
          {level === '80' ? (
            <Notice
              tone="warn"
              title="You have used 80% of this month's credits"
              action={<BillingLink>See top-up packs</BillingLink>}
            >
              {credits?.balance != null ? `${formatNumber(credits.balance)} credits left. ` : ''}
              Consider a top-up pack so AI actions do not pause.
            </Notice>
          ) : null}
        </div>

        {loading && !hasData ? <LoadingState /> : null}
        {error ? <AiErrorState error={error} isOwner={isOwner} onRetry={load} /> : null}

        {hasData ? (
          <>
            <KpiRow>
              <KpiCard
                label="Balance"
                value={formatNumber(balance)}
                hint="Credits available"
                tone="accent"
              />
              <KpiCard
                label="Used this month"
                value={formatNumber(used)}
                hint={allowance ? `of ${formatNumber(allowance)}` : 'this period'}
              />
              <KpiCard
                label="Posts published"
                value={formatNumber(usage?.totals?.postsPublished || 0)}
                hint="Last 30 days"
                tone="soft"
              />
              <KpiCard
                label="Posts scheduled"
                value={formatNumber(usage?.totals?.postsScheduled || 0)}
                hint="Waiting to go out"
              />
            </KpiRow>

            {tab === 'overview' ? (
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
                <ContentCard>
                  <CreditMeter
                    used={used}
                    allowance={allowance}
                    reserved={credits?.reserved || 0}
                    topupBalance={credits?.topupBalance || 0}
                    balance={credits?.balance}
                    periodStart={usage?.periodStart || credits?.periodStart}
                    periodEnd={usage?.periodEnd || credits?.periodEnd}
                  />
                </ContentCard>
                <ContentCard>
                  <SectionTitle title="By action" description="Where credits went" />
                  <div className="mt-3">
                    <ActionBreakdown rows={usage?.byAction || []} />
                  </div>
                </ContentCard>
              </div>
            ) : null}

            {tab === 'activity' ? (
              <ContentCard>
                <SectionTitle title="Recent activity" description="Latest credit events" />
                <div className="mt-3">
                  <RecentActivity rows={usage?.recent || []} />
                </div>
              </ContentCard>
            ) : null}

            {tab === 'topups' ? <TopUpNote /> : null}

            <p className="px-1 text-[12px] text-[#3a2424]">
              Want to make something with your credits?{' '}
              <Link
                to="/ai-studio"
                className={`rounded-sm font-semibold text-[#6d0808] underline ${FOCUS_RING}`}
              >
                Open the AI studio
              </Link>
            </p>
          </>
        ) : null}
      </PageScroll>
    </PageShell>
  )
}

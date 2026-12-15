import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import PageShell, { PageScroll, EmptyState, KpiRow, KpiCard, ContentCard, StatusPill, SectionTitle } from '../components/PageShell'
import { Skeleton } from '../components/Skeleton'
import ConfirmDialog from '../components/ConfirmDialog'
import IntegrationCard from '../components/connect/IntegrationCard'
import { clearSection } from '../components/connect/CredentialForm'
import { FOCUS_RING, GROUP_COPY, GROUP_ORDER, statusOf } from '../components/connect/connectUi'
import { fetchConnectChannels, startChannelConnect, disconnectChannel } from '../lib/connectApi'
import { removeStoreCredentials } from '../lib/marketplaceApi'
import { hasBackend } from '../lib/backendApi'
import { useAppData } from '../contexts/AppDataContext'
import { showToast } from '../lib/toast'

const RETURN_NAMES = { twitter: 'x' }
const GRID = 'grid grid-cols-1 items-start gap-3 md:grid-cols-2 xl:grid-cols-3'
const TABS = [
  { id: 'all', label: 'All integrations' },
  { id: 'Social', label: 'Social' },
  { id: 'Email', label: 'Email' },
  { id: 'Marketplace', label: 'Marketplace' },
  { id: 'Other', label: 'Other' },
]

function LoadingState() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading integrations">
      <Skeleton className="h-24 w-full" />
      <div className={GRID}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="saas-content-card p-4">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-5 h-8 w-24" />
          </div>
        ))}
      </div>
    </div>
  )
}

function disconnectCopy(channel) {
  if (!channel) return ''
  if (channel.method === 'store') {
    return 'This removes the saved store credentials. Marketplace sync to this store will stop until you connect it again.'
  }
  if (channel.configSection === 'meta') {
    return 'This removes the saved Page token, so Facebook and Instagram stop publishing until you add it again.'
  }
  if (channel.configSection === 'quora') return 'This removes your saved Quora profile.'
  return 'Scheduled posts for this channel will stop publishing until you connect it again.'
}

export default function ConnectPage() {
  const appData = useAppData()
  const [searchParams, setSearchParams] = useSearchParams()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState({})
  const [confirm, setConfirm] = useState(null)
  const [tab, setTab] = useState('all')
  const handledReturn = useRef(false)

  const load = useCallback(async ({ refresh = false, quiet = false } = {}) => {
    if (!hasBackend()) {
      setError('Connecting accounts needs the live app. Please try again later.')
      setLoading(false)
      return null
    }
    if (!quiet) {
      setLoading(true)
      setError('')
    }
    try {
      const next = await fetchConnectChannels({ refresh })
      setData(next)
      setError('')
      return next
    } catch {
      if (!quiet) setError('We could not load your integrations. Check your connection and try again.')
      return null
    } finally {
      if (!quiet) setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (handledReturn.current) return
    handledReturn.current = true
    const connected = searchParams.get('connected')
    const failed = searchParams.get('error')
    if (!connected && !failed) {
      load()
      return
    }
    const raw = (connected || searchParams.get('platform') || '').toLowerCase()
    const id = RETURN_NAMES[raw] || raw
    load({ refresh: true }).then((loaded) => {
      const name = loaded?.channels?.find((c) => c.id === id)?.label || 'Your account'
      if (failed) showToast(`We could not connect ${name}. Please try again.`, 'error')
      else showToast(`${name} is connected.`)
    })
    setSearchParams({}, { replace: true })
  }, [searchParams, setSearchParams, load])

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState !== 'visible') return
      load({ refresh: true, quiet: true })
    }
    const id = window.setInterval(tick, 12_000)
    window.addEventListener('focus', tick)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('focus', tick)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [load])

  const onConnect = async (channel) => {
    setBusy((b) => ({ ...b, [channel.id]: 'connect' }))
    try {
      const { authUrl } = await startChannelConnect(channel.connectVia || channel.id)
      window.location.assign(authUrl)
    } catch (err) {
      showToast(err.message || 'Something went wrong. Please try again.', 'error')
      setBusy((b) => ({ ...b, [channel.id]: null }))
    }
  }

  const runDisconnect = async () => {
    const channel = confirm
    if (!channel) return
    setBusy((b) => ({ ...b, [channel.id]: 'disconnect' }))
    try {
      if (channel.method === 'oneclick') {
        await disconnectChannel(channel.id)
        if (channel.via === 'native') await appData.refreshFromServer?.()
      } else if (channel.method === 'store') {
        await removeStoreCredentials(channel.id)
      } else {
        await clearSection(appData, channel.configSection)
      }
      showToast(`${channel.label} is disconnected.`)
      await load()
    } catch (err) {
      showToast(err.message || 'Something went wrong. Please try again.', 'error')
    } finally {
      setBusy((b) => ({ ...b, [channel.id]: null }))
    }
  }

  const channels = data?.channels || []
  const usable = useMemo(
    () => channels.filter((c) => statusOf(c) !== 'unavailable' && c.status !== 'not_applicable'),
    [channels],
  )
  const connectedList = usable.filter((c) => c.status === 'connected')
  const attention = usable.filter((c) => c.status === 'needs_reconnect' || c.status === 'incomplete').length
  const canAddAnother = Boolean(data && data.limit > 0 && data.used < data.limit)
  const healthPct = usable.length ? Math.round((connectedList.length / usable.length) * 100) : 0

  const filteredGroups = useMemo(() => {
    const pool = tab === 'all' ? channels : channels.filter((c) => c.group === tab)
    return GROUP_ORDER.map((name) => ({
      name,
      items: pool.filter((c) => c.group === name),
    })).filter((g) => g.items.length)
  }, [channels, tab])

  return (
    <PageShell>
      <PageHeader
        title="Connect"
        subtitle="Connect and manage your social, email, marketplace and automation accounts in one place"
        action={
          data ? (
            <button
              type="button"
              className={`btn-secondary px-3.5 py-1.5 text-xs ${FOCUS_RING}`}
              onClick={() => load({ refresh: true })}
              disabled={loading}
            >
              {loading ? 'Checking…' : 'Check status'}
            </button>
          ) : null
        }
      />

      <PageScroll className="space-y-4 pb-6">
        {loading && !data ? <LoadingState /> : null}

        {error ? (
          <div role="alert" className="flex flex-col items-start gap-3 saas-content-card border border-rose-200 bg-rose-50 p-4">
            <p className="text-sm text-[#2D0000]">{error}</p>
            {hasBackend() ? (
              <button type="button" className={`btn-secondary text-sm ${FOCUS_RING}`} onClick={() => load()}>
                Try again
              </button>
            ) : null}
          </div>
        ) : null}

        {data && !error ? (
          <>
            <KpiRow>
              <KpiCard label="Connected accounts" value={connectedList.length} hint={`of ${usable.length} available`} tone="accent" />
              <KpiCard label="Platforms" value={usable.length} />
              <KpiCard label="Account health" value={`${healthPct}%`} hint="Share connected" tone="soft" />
              <KpiCard
                label="Status"
                value={attention ? `${attention} need attention` : 'All clear'}
                hint={attention ? 'Reconnect or finish setup' : `${connectedList.length} active`}
              />
            </KpiRow>

            <div className="saas-tabs">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`saas-tab ${tab === t.id ? 'saas-tab--active' : ''}`}
                >
                  {t.label}
                  {t.id === 'all' ? ` (${usable.length})` : ''}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)]">
              <ContentCard className="min-h-[16rem]">
                <SectionTitle title="Connected accounts" description="Ready to publish or sync" />
                {connectedList.length === 0 ? (
                  <p className="mt-4 text-xs font-medium text-[#3a2424]">Nothing connected yet. Use Add integration on the right.</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {connectedList.map((c) => (
                      <li
                        key={c.id}
                        className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[#757D6F]/20 bg-[#f7f7f7] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#2D0000]">{c.label}</p>
                          <p className="truncate text-[11px] text-[#3a2424]">{c.group}</p>
                        </div>
                        <StatusPill tone="success">Connected</StatusPill>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-4">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-[#3a2424]">Integration health</p>
                  <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-[#2D0000]/08">
                    <span className="bg-[#5a6b52]" style={{ width: `${healthPct}%` }} />
                    <span className="bg-[#b45309]" style={{ width: `${usable.length ? Math.round((attention / usable.length) * 100) : 0}%` }} />
                    <span className="flex-1 bg-[#757D6F]/25" />
                  </div>
                  <p className="mt-1.5 text-[11px] font-medium text-[#3a2424]">
                    {connectedList.length} active · {attention} attention · {Math.max(0, usable.length - connectedList.length - attention)} not connected
                  </p>
                </div>
              </ContentCard>

              <div className="min-w-0 space-y-4">
                <SectionTitle title="Add integration" description="Connect social, email, and marketplace accounts" />
                {filteredGroups.length === 0 ? (
                  <EmptyState title="No integrations" description="Integrations will show here once they are available." />
                ) : null}
                {filteredGroups.map((g) => {
                  const done = g.items.filter((c) => c.status === 'connected').length
                  const countable = g.items.filter((c) => c.status !== 'not_applicable').length
                  return (
                    <section key={g.name} aria-labelledby={`group-${g.name}`} className="saas-content-card p-4">
                      <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <h2
                            id={`group-${g.name}`}
                            className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[#2D0000]"
                          >
                            {g.name}
                          </h2>
                          <p className="text-[12.5px] text-[#3a2424]">{GROUP_COPY[g.name]}</p>
                        </div>
                        {countable ? (
                          <p className="text-[12px] font-semibold text-[#3a2424]">
                            {done} of {countable} connected
                          </p>
                        ) : null}
                      </div>
                      <div className={GRID}>
                        {g.items.map((channel) => (
                          <IntegrationCard
                            key={channel.id}
                            channel={channel}
                            busy={busy[channel.id]}
                            canAddAnother={canAddAnother}
                            onConnect={onConnect}
                            onDisconnect={setConfirm}
                            onChanged={() => load()}
                          />
                        ))}
                      </div>
                    </section>
                  )
                })}
              </div>
            </div>
          </>
        ) : null}
      </PageScroll>

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={runDisconnect}
        title={confirm ? `Disconnect ${confirm.label}?` : 'Disconnect?'}
        message={disconnectCopy(confirm)}
        confirmLabel="Disconnect"
        destructive
      />
    </PageShell>
  )
}

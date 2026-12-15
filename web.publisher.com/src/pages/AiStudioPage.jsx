import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import PageShell, { PageScroll, ContentCard, SectionTitle } from '../components/PageShell'
import { Skeleton } from '../components/Skeleton'
import IdeaForm from '../components/ai/IdeaForm'
import IdeaCard from '../components/ai/IdeaCard'
import IdeaHistory from '../components/ai/IdeaHistory'
import GeneratedTable from '../components/ai/GeneratedTable'
import { AiErrorState, CARD, HEADING, Notice, FOCUS_RING, formatNumber } from '../components/ai/aiUi'
import { DEFAULT_AI_CHANNELS, fetchAiCredits, generateIdeas } from '../lib/aiApi'
import { fetchConnectChannels } from '../lib/connectApi'
import { isPlatformAdmin } from '../lib/admin'
import { useAuth } from '../contexts/AuthContext'
import { useAppData } from '../contexts/AppDataContext'
import { showToast } from '../lib/toast'

const TABS = [
  { id: 'create', label: 'Create' },
  { id: 'creations', label: 'My Creations' },
  { id: 'history', label: 'History' },
  { id: 'settings', label: 'Settings' },
]

const TOOLS = [
  { id: 'writer', label: 'Content Writer', desc: 'Posts, captions and channel drafts.', active: true },
  { id: 'video_script', label: 'Video Script', desc: 'Short-form hooks, scenes and CTA.', active: true },
  {
    id: 'product_description',
    label: 'Product Description',
    desc: 'Marketplace listing copy for your stores.',
    active: true,
  },
  { id: 'hashtags', label: 'Hashtag Helper', desc: 'Find relevant hashtags.', active: false },
  { id: 'images', label: 'Image Ideas', desc: 'Get creative image concepts.', active: false },
  { id: 'rewrite', label: 'Rewrite & Improve', desc: 'Refine and enhance content.', active: false },
]

async function loadChannelOptions() {
  try {
    const res = await fetchConnectChannels()
    const connected = (res.channels || [])
      .filter((c) => c.group === 'Social' && c.status === 'connected')
      .map((c) => c.id)
      .filter((id) => DEFAULT_AI_CHANNELS.includes(id))
    if (connected.length) return { options: connected, selected: connected, fromConnected: true }
  } catch {
    /* fall back */
  }
  return { options: DEFAULT_AI_CHANNELS, selected: ['linkedin', 'x', 'instagram'], fromConnected: false }
}

function SparkleIcon({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3zM19 15l.9 2.3L22 18.2l-2.1.8L19 21l-.9-2L16 18.2l2.1-.9L19 15z"
      />
    </svg>
  )
}

function IdeaSkeletons({ count }) {
  return (
    <div className="space-y-3" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={`${CARD} space-y-3 p-5`}>
          <Skeleton className="h-4 w-20 animate-pulse !bg-[#eeead7]" />
          <Skeleton className="h-5 w-2/3 animate-pulse !bg-[#eeead7]" />
          <Skeleton className="h-20 w-full animate-pulse !bg-[#eeead7]" />
        </div>
      ))}
    </div>
  )
}

export default function AiStudioPage() {
  const { user } = useAuth()
  const appData = useAppData()
  const isOwner = isPlatformAdmin(user?.email)
  const [credits, setCredits] = useState(null)
  const [creditsError, setCreditsError] = useState(null)
  const [channels, setChannels] = useState(null)
  const [generating, setGenerating] = useState(0)
  const [genError, setGenError] = useState(null)
  const [ideas, setIdeas] = useState([])
  const [announce, setAnnounce] = useState('')
  const [historyKey, setHistoryKey] = useState(0)
  const [lastRequest, setLastRequest] = useState(null)
  const [tab, setTab] = useState('create')
  const [openIdeaId, setOpenIdeaId] = useState(null)
  const [toolId, setToolId] = useState('writer')
  const activeTool = TOOLS.find((t) => t.id === toolId) || TOOLS[0]

  const loadCredits = useCallback(async () => {
    setCreditsError(null)
    try {
      setCredits(await fetchAiCredits())
    } catch (err) {
      setCreditsError(err)
    }
  }, [])

  useEffect(() => {
    loadCredits()
    loadChannelOptions().then(setChannels)
  }, [loadCredits])

  const notConfigured = credits?.aiConfigured === false || creditsError?.code === 'AI_NOT_CONFIGURED'
  const exhausted = (credits && (credits.alert === '100' || credits.balance <= 0)) || genError?.code === 'CREDITS_EXHAUSTED'
  const blocked = notConfigured || exhausted || creditsError?.code === 'PLAN_REQUIRED'
  const allowance = credits?.monthlyAllowance || 0
  const used = credits?.used || 0
  const balance = credits?.balance

  const onGenerate = async (body) => {
    setGenerating(body.count)
    setGenError(null)
    setLastRequest(body)
    setAnnounce(`Generating ${body.count} ${body.count === 1 ? 'idea' : 'ideas'}.`)
    setTab('create')
    try {
      const res = await generateIdeas(body)
      setIdeas(res.ideas || [])
      setCredits((c) =>
        c && res.balance != null ? { ...c, balance: res.balance, used: (c.used || 0) + (res.creditsCharged || 0) } : c,
      )
      const n = res.ideas?.length || 0
      setAnnounce(`${n} ${n === 1 ? 'idea is' : 'ideas are'} ready for review. ${res.creditsCharged ?? 0} credits used.`)
      setHistoryKey((k) => k + 1)
      loadCredits()
    } catch (err) {
      setGenError(err)
      setAnnounce(err.code === 'CREDITS_EXHAUSTED' ? 'You have run out of AI credits.' : 'Generating ideas failed.')
    } finally {
      setGenerating(0)
    }
  }

  const onIdeaChanged = (updated, message) => {
    setIdeas((prev) => prev.map((i) => (i.id === updated.id ? { ...i, ...updated } : i)))
    if (message) {
      showToast(message)
      setAnnounce(message)
    }
    if (updated.status === 'approved' || updated.status === 'scheduled') appData.refreshFromServer?.()
  }

  const onIdeaError = (err) => {
    const msg = err?.message || 'Something went wrong. Please try again.'
    showToast(msg, 'error')
    setAnnounce(msg)
  }

  const openIdea = ideas.find((i) => i.id === openIdeaId)

  return (
    <PageShell>
      <PageHeader
        title={
          <span className="inline-flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[#6d0808] text-[#eeead7]">
              <SparkleIcon className="h-4 w-4" />
            </span>
            AI Studio
          </span>
        }
        subtitle="Generate high-quality, platform-ready content with AI. Create, review and approve before publishing."
        action={
          credits ? (
            <Link
              to="/usage"
              className={`inline-flex items-center gap-2 rounded-full border border-[#757D6F]/30 bg-[#eeead7] px-3 py-1.5 text-xs font-bold text-[#2D0000] ${FOCUS_RING}`}
            >
              <span aria-hidden>▣</span>
              {allowance > 0
                ? `${formatNumber(used)} / ${formatNumber(allowance)} Credits`
                : `${formatNumber(balance)} Credits`}
            </Link>
          ) : null
        }
      />

      <div className="saas-tabs mb-3 shrink-0">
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

      <PageScroll className="space-y-4 pb-6">
        <p className="sr-only" aria-live="polite" role="status">
          {announce}
        </p>

        {notConfigured ? <AiErrorState error={{ code: 'AI_NOT_CONFIGURED' }} isOwner={isOwner} /> : null}
        {!notConfigured && exhausted ? <AiErrorState error={{ code: 'CREDITS_EXHAUSTED' }} /> : null}
        {!notConfigured && !exhausted && credits?.alert === '80' ? (
          <Notice tone="warn" title="You have used 80% of this month's credits">
            {formatNumber(credits.balance)} credits left.{' '}
            <Link to="/billing" className={`rounded-sm font-semibold underline ${FOCUS_RING}`}>
              Add a top-up pack
            </Link>
          </Notice>
        ) : null}
        {creditsError && !['AI_NOT_CONFIGURED', 'CREDITS_EXHAUSTED'].includes(creditsError.code) ? (
          <AiErrorState error={creditsError} isOwner={isOwner} onRetry={loadCredits} />
        ) : null}

        {tab === 'history' ? (
          <IdeaHistory refreshKey={historyKey} onChanged={onIdeaChanged} onError={onIdeaError} isOwner={isOwner} />
        ) : null}

        {tab === 'creations' ? (
          <section className="space-y-3" aria-labelledby="ai-creations-title">
            <h2 id="ai-creations-title" className={`${HEADING} text-lg`}>
              My Creations
            </h2>
            {ideas.length === 0 ? (
              <ContentCard className="p-6 text-center text-sm font-semibold text-[#2D0000]">
                Generated ideas from this session appear here. Switch to Create to make more.
              </ContentCard>
            ) : (
              ideas.map((idea) => (
                <IdeaCard key={idea.id} idea={idea} onChanged={onIdeaChanged} onError={onIdeaError} />
              ))
            )}
          </section>
        ) : null}

        {tab === 'settings' ? (
          <ContentCard className="max-w-xl space-y-3 p-5">
            <SectionTitle title="AI settings" description="Credits and workspace defaults" />
            <p className="text-sm font-semibold text-[#2D0000]">
              {credits
                ? allowance > 0
                  ? `${formatNumber(used)} used of ${formatNumber(allowance)} monthly credits · ${formatNumber(balance)} left`
                  : `${formatNumber(balance)} credits available`
                : 'Loading credit balance…'}
            </p>
            <div className="flex flex-wrap gap-2">
              <Link to="/usage" className="btn-secondary px-3 py-2 text-xs">
                Open Usage
              </Link>
              <Link to="/billing" className="btn-primary px-3 py-2 text-xs">
                Top up credits
              </Link>
            </div>
          </ContentCard>
        ) : null}

        {tab === 'create' ? (
          <div className="space-y-4">
            <div className="ai-studio-grid grid grid-cols-1 items-start gap-4 xl:grid-cols-[15rem_minmax(0,1fr)_15.5rem]">
              <ContentCard className="!p-3">
                <SectionTitle title="AI Tools" description="Pick a workspace" />
                <ul className="mt-2 space-y-1">
                  {TOOLS.map((tool) => (
                    <li key={tool.id}>
                      {tool.active ? (
                        <button
                          type="button"
                          onClick={() => setToolId(tool.id)}
                          className={`w-full rounded-[var(--radius-sm)] px-3 py-2.5 text-left transition ${FOCUS_RING} ${
                            toolId === tool.id
                              ? 'bg-[#6d0808]/10 ring-1 ring-[#6d0808]/30'
                              : 'hover:bg-[#2D0000]/04'
                          }`}
                        >
                          <p className="text-sm font-bold text-[#2D0000]">{tool.label}</p>
                          <p className="text-[11px] font-semibold text-[#2D0000]">{tool.desc}</p>
                        </button>
                      ) : (
                        <div className="rounded-[var(--radius-sm)] px-3 py-2.5 opacity-70">
                          <p className="text-sm font-bold text-[#2D0000]">{tool.label}</p>
                          <p className="text-[11px] font-semibold text-[#2D0000]">{tool.desc}</p>
                          <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-[#6d0808]">
                            Coming next
                          </p>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </ContentCard>

              <div className="min-w-0 space-y-3">
                {channels ? (
                  <IdeaForm
                    key={`${channels.options.join(',')}:${activeTool.id}`}
                    channelOptions={channels.options}
                    defaultSelected={
                      activeTool.id === 'video_script'
                        ? (() => {
                            const shorts = channels.options.filter((c) =>
                              ['instagram', 'tiktok', 'youtube', 'facebook', 'threads'].includes(c),
                            )
                            return shorts.length ? shorts : channels.selected
                          })()
                        : channels.selected
                    }
                    credits={credits}
                    busy={Boolean(generating)}
                    blocked={blocked}
                    onGenerate={onGenerate}
                    mode={activeTool.id}
                  />
                ) : (
                  <div className={`${CARD} space-y-3 p-5`} aria-busy="true">
                    <Skeleton className="h-5 w-40 animate-pulse !bg-[#eeead7]" />
                    <Skeleton className="h-16 w-full animate-pulse !bg-[#eeead7]" />
                  </div>
                )}
                {channels && !channels.fromConnected ? (
                  <p className="text-[12px] font-semibold text-[#2D0000]">
                    No channels connected yet, so all channels are shown.{' '}
                    <Link to="/connect" className={`font-semibold text-[#6d0808] underline ${FOCUS_RING}`}>
                      Connect channels
                    </Link>
                  </p>
                ) : null}
                {genError && genError.code !== 'CREDITS_EXHAUSTED' ? (
                  <AiErrorState
                    error={genError}
                    isOwner={isOwner}
                    onRetry={lastRequest ? () => onGenerate(lastRequest) : undefined}
                  />
                ) : null}
                {generating ? <IdeaSkeletons count={generating} /> : null}
              </div>

              <div className="space-y-3">
                <ContentCard className="!p-3">
                  <SectionTitle title="Quick Actions" />
                  <div className="mt-2 grid grid-cols-1 gap-2">
                    <Link
                      to="/compose"
                      className="flex min-h-[3.25rem] items-center justify-center rounded-[var(--radius-sm)] border border-[#757D6F]/25 bg-[#eeead7] px-3 text-center text-[12px] font-bold text-[#2D0000] hover:bg-[#f7f4e8]"
                    >
                      Open Compose
                    </Link>
                    <Link
                      to="/connect"
                      className="flex min-h-[3.25rem] items-center justify-center rounded-[var(--radius-sm)] border border-[#757D6F]/25 bg-[#eeead7] px-3 text-center text-[12px] font-bold text-[#2D0000] hover:bg-[#f7f4e8]"
                    >
                      Connect Channels
                    </Link>
                    <Link
                      to="/usage"
                      className="flex min-h-[3.25rem] items-center justify-center rounded-[var(--radius-sm)] border border-[#757D6F]/25 bg-white px-3 text-center text-[12px] font-bold text-[#2D0000] hover:bg-[#eeead7]"
                    >
                      Usage
                    </Link>
                    <Link
                      to="/billing"
                      className="flex min-h-[3.25rem] items-center justify-center rounded-[var(--radius-sm)] bg-[#6d0808] px-3 text-center text-[12px] font-bold text-[#eeead7] hover:bg-[#520606]"
                    >
                      Top up credits
                    </Link>
                  </div>
                </ContentCard>
              </div>
            </div>

            <GeneratedTable
              ideas={ideas}
              onOpen={(idea) => setOpenIdeaId(idea.id)}
              emptyHint="Your ideas will show here after you generate. Each row is a pack with copy per channel."
            />

            {openIdea ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className={`${HEADING} text-base`}>Idea detail</h3>
                  <button
                    type="button"
                    className="btn-secondary px-3 py-1.5 text-xs"
                    onClick={() => setOpenIdeaId(null)}
                  >
                    Close
                  </button>
                </div>
                <IdeaCard idea={openIdea} onChanged={onIdeaChanged} onError={onIdeaError} />
              </div>
            ) : null}
          </div>
        ) : null}
      </PageScroll>
    </PageShell>
  )
}

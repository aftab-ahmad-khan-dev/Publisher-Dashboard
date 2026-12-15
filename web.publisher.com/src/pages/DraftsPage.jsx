import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAppData } from '../contexts/AppDataContext'
import { PlatformIconGroup } from '../components/PlatformIcon'
import PageHeader from '../components/PageHeader'
import PageShell, {
  PageScroll,
  KpiRow,
  KpiCard,
  EmptyState,
  ContentCard,
  SectionTitle,
} from '../components/PageShell'
import DraftPreviewPanel from '../components/drafts/DraftPreviewPanel'
import { formatDraftDate } from '../lib/draftUtils'
import { PLATFORM_META } from '../lib/constants'

const TABS = [
  { id: 'all', label: 'All drafts' },
  { id: 'platform', label: 'By platform' },
  { id: 'ready', label: 'Ready' },
]

function daysAgo(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  d.setHours(0, 0, 0, 0)
  return d
}

function platformsOf(draft) {
  return Object.entries(draft.platforms || {})
    .filter(([, on]) => on)
    .map(([p]) => p)
}

function isReady(draft) {
  return platformsOf(draft).length > 0 && String(draft.body || '').trim().length > 0
}

export default function DraftsPage() {
  const { drafts, deleteDraft } = useAppData()
  const navigate = useNavigate()
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(null)

  const openDraft = (id) => navigate('/compose', { state: { draftId: id } })

  const last7 = useMemo(() => {
    const cut = daysAgo(7)
    return drafts.filter((d) => new Date(d.updatedAt || d.createdAt || 0) >= cut).length
  }, [drafts])

  const readyCount = useMemo(() => drafts.filter(isReady).length, [drafts])

  const platformCounts = useMemo(() => {
    const counts = {}
    for (const d of drafts) {
      for (const p of platformsOf(d)) counts[p] = (counts[p] || 0) + 1
    }
    return Object.entries(counts)
      .map(([key, count]) => ({ key, label: PLATFORM_META[key]?.label || key, count }))
      .sort((a, b) => b.count - a.count)
  }, [drafts])

  const platformMax = Math.max(1, ...platformCounts.map((p) => p.count))

  const overTime = useMemo(() => {
    const start = daysAgo(6)
    return Array.from({ length: 7 }, (_, i) => {
      const day = new Date(start)
      day.setDate(start.getDate() + i)
      const key = day.toDateString()
      const count = drafts.filter(
        (d) => new Date(d.updatedAt || d.createdAt || 0).toDateString() === key,
      ).length
      return {
        label: day.toLocaleDateString(undefined, { weekday: 'short' }),
        count,
      }
    })
  }, [drafts])
  const overMax = Math.max(1, ...overTime.map((d) => d.count))

  const filtered = useMemo(() => {
    let list = drafts
    if (tab === 'ready') list = list.filter(isReady)
    const q = query.trim().toLowerCase()
    if (q) {
      list = list.filter((d) => `${d.title || ''} ${d.body || ''}`.toLowerCase().includes(q))
    }
    return list
  }, [drafts, tab, query])

  const selected = filtered.find((d) => d.id === selectedId) || filtered[0] || null

  return (
    <PageShell>
      <PageHeader
        title="Drafts"
        subtitle="Manage, edit, organize and prepare your content before publishing"
        action={
          <Link to="/compose" className="btn-primary px-3 py-1.5 text-xs">
            + New post
          </Link>
        }
      />

      <KpiRow className="mb-4 shrink-0">
        <KpiCard label="Total drafts" value={drafts.length} tone="accent" />
        <KpiCard label="Last 7 days" value={last7} hint="Updated recently" />
        <KpiCard
          label="Ready to publish"
          value={readyCount}
          hint={drafts.length ? `${Math.round((readyCount / drafts.length) * 100)}% of drafts` : 'Add platforms + body'}
          tone="soft"
        />
        <KpiCard label="With platforms" value={drafts.filter((d) => platformsOf(d).length).length} />
      </KpiRow>

      <PageScroll className="space-y-4">
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-3">
          <ContentCard>
            <SectionTitle title="Drafts by platform" description="Active platform toggles on drafts" />
            {platformCounts.length === 0 ? (
              <p className="py-6 text-center text-xs font-medium text-[#3a2424]">
                {drafts.length ? 'No platforms selected yet' : 'Charts fill when you save drafts'}
              </p>
            ) : (
              <ul className="mt-2 space-y-2.5">
                {platformCounts.map((row) => (
                  <li key={row.key}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#2D0000]">{row.label}</span>
                      <span className="tabular-nums font-bold text-[#6d0808]">{row.count}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#2D0000]/08">
                      <span
                        className="block h-full rounded-full bg-[#6d0808]"
                        style={{ width: `${Math.round((row.count / platformMax) * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </ContentCard>

          <ContentCard>
            <SectionTitle title="Drafts over time" description="Updates in the last 7 days" />
            <div className="mt-3 flex h-28 items-end gap-1.5">
              {overTime.map((d) => (
                <div key={d.label} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                  <div className="flex h-20 w-full items-end rounded-t bg-[#2D0000]/06">
                    <span
                      className="w-full rounded-t bg-[#6d0808]/85"
                      style={{
                        height: `${d.count ? Math.max(6, Math.round((d.count / overMax) * 100)) : 4}%`,
                      }}
                      title={`${d.count}`}
                    />
                  </div>
                  <span className="text-[9px] font-semibold text-[#3a2424]">{d.label}</span>
                </div>
              ))}
            </div>
          </ContentCard>

          <ContentCard>
            <SectionTitle title="Draft status" description="Quick readiness breakdown" />
            <ul className="mt-3 space-y-3">
              {[
                { label: 'Ready to publish', count: readyCount },
                { label: 'In progress', count: Math.max(0, drafts.length - readyCount) },
                { label: 'Empty body', count: drafts.filter((d) => !String(d.body || '').trim()).length },
                { label: 'No platforms', count: drafts.filter((d) => !platformsOf(d).length).length },
              ].map((row) => (
                <li key={row.label}>
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-[#2D0000]">{row.label}</span>
                    <span className="font-bold tabular-nums text-[#6d0808]">{row.count}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#2D0000]/08">
                    <span
                      className="block h-full rounded-full bg-[#a86a64]"
                      style={{
                        width: `${drafts.length ? Math.round((row.count / drafts.length) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </ContentCard>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_18rem]">
          <ContentCard className="min-w-0 !p-0 overflow-hidden">
            <div className="flex flex-wrap items-center gap-2 border-b border-[#757D6F]/20 px-3 py-2.5">
              <div className="saas-tabs">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`saas-tab ${tab === t.id ? 'saas-tab--active' : ''}`}
                  >
                    {t.label}
                    {t.id === 'all' ? ` (${drafts.length})` : ''}
                  </button>
                ))}
              </div>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search drafts…"
                className="saas-input ml-auto h-8 max-w-xs flex-1 text-xs"
              />
            </div>

            {drafts.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No drafts yet"
                  description="Save work from Compose to pick up later without losing caption, platforms, or images."
                  action={
                    <Link to="/compose" className="btn-primary px-4 py-2 text-xs">
                      Start composing
                    </Link>
                  }
                />
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No matches"
                  description="Try a different search, or clear filters."
                  action={
                    <button type="button" className="btn-secondary px-3 py-1.5 text-xs" onClick={() => setQuery('')}>
                      Clear search
                    </button>
                  }
                />
              </div>
            ) : tab === 'platform' ? (
              <div className="divide-y divide-[#757D6F]/15">
                {platformCounts.map((row) => (
                  <div key={row.key} className="px-4 py-3">
                    <p className="text-xs font-bold text-[#2D0000]">
                      {row.label} · {row.count}
                    </p>
                    <ul className="mt-2 space-y-1">
                      {filtered
                        .filter((d) => platformsOf(d).includes(row.key))
                        .map((draft) => (
                          <DraftRow
                            key={draft.id}
                            draft={draft}
                            active={selected?.id === draft.id}
                            onSelect={() => setSelectedId(draft.id)}
                            onEdit={() => openDraft(draft.id)}
                          />
                        ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <ul className="divide-y divide-[#757D6F]/15">
                {filtered.map((draft) => (
                  <li key={draft.id}>
                    <DraftRow
                      draft={draft}
                      active={selected?.id === draft.id}
                      onSelect={() => setSelectedId(draft.id)}
                      onEdit={() => openDraft(draft.id)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </ContentCard>

          <div className="min-h-[22rem] xl:sticky xl:top-0 xl:self-start">
            <DraftPreviewPanel
              draft={selected}
              onEdit={openDraft}
              onDelete={(id) => {
                deleteDraft(id)
                setSelectedId(null)
              }}
            />
          </div>
        </div>
      </PageScroll>
    </PageShell>
  )
}

function DraftRow({ draft, active, onSelect, onEdit }) {
  const platforms = platformsOf(draft)
  return (
    <button
      type="button"
      onClick={onSelect}
      onDoubleClick={onEdit}
      className={`flex w-full items-center gap-3 px-4 py-3 text-left transition ${
        active ? 'bg-[#6d0808]/08' : 'hover:bg-[#2D0000]/03'
      }`}
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[#f7f7f7] text-[10px] font-bold text-[#6d0808]">
        {(draft.title || 'D').slice(0, 1).toUpperCase()}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-[#2D0000]">{draft.title || 'Untitled draft'}</p>
        <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-[#3a2424]">
          {draft.body || 'Empty draft'}
        </p>
      </div>
      <PlatformIconGroup platforms={platforms} size="sm" />
      <span className="hidden shrink-0 text-[10px] font-semibold text-[#3a2424] sm:inline">
        {formatDraftDate(draft.updatedAt)}
      </span>
    </button>
  )
}

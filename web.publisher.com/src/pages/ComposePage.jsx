import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { usePostState } from '../hooks/usePostState'
import { useAppData } from '../contexts/AppDataContext'
import { getNextScheduleSlot } from '../lib/scheduleUtils'
import { getConnectionSummary } from '../lib/connections'
import ComposerPanel from '../components/ComposerPanel'
import PreviewPanel from '../components/PreviewPanel'
import PublishControls from '../components/PublishControls'
import PageHeader from '../components/PageHeader'
import PageShell, {
  PageBody,
  PageScroll,
  ContentCard,
  SectionTitle,
  StatusPill,
} from '../components/PageShell'
import PlatformIcon from '../components/PlatformIcon'
import ToggleSwitch from '../components/ToggleSwitch'
import { PLATFORM_META, PLATFORM_ORDER } from '../lib/constants'

const STEPS = [
  { id: 'compose', label: 'Compose', target: '#compose-editor' },
  { id: 'preview', label: 'Preview', target: '#compose-preview' },
  { id: 'schedule', label: 'Schedule / Publish', target: '#compose-publish' },
]

const CONN_KEY = {
  facebook: 'metaReady',
  instagram: 'metaReady',
  linkedin: 'linkedInReady',
  reddit: 'redditReady',
  pinterest: 'pinterestReady',
  threads: 'threadsReady',
  youtube: 'youtubeReady',
  quora: 'quoraReady',
  x: 'xReady',
  tiktok: 'tiktokReady',
}

function ComposeStepper({ activeStep, onSelect }) {
  return (
    <nav className="compose-stepper shrink-0" aria-label="Compose steps">
      {STEPS.map((step, i) => (
        <span key={step.id} className="contents">
          {i > 0 ? <span className="compose-stepper__sep max-xl:hidden" aria-hidden /> : null}
          <button
            type="button"
            onClick={() => onSelect(step.id, step.target)}
            className={`compose-stepper__item ${activeStep === step.id ? 'compose-stepper__item--active' : ''}`}
          >
            <span className="compose-stepper__dot">{i + 1}</span>
            {step.label}
          </button>
        </span>
      ))}
    </nav>
  )
}

function ComposePlatformsAside({ platforms, togglePlatform, summary }) {
  const enabledCount = Object.values(platforms || {}).filter(Boolean).length

  return (
    <ContentCard className="!p-3">
      <SectionTitle title="Publish to Platforms" description={`${enabledCount} selected`} />
      <ul className="mt-3 space-y-1.5">
        {PLATFORM_ORDER.map((key) => {
          const meta = PLATFORM_META[key]
          const on = !!platforms[key]
          const connected = !!summary?.[CONN_KEY[key]]
          return (
            <li
              key={key}
              className="flex items-center gap-2 rounded-xl border border-[#757D6F]/15 bg-white/50 px-2.5 py-2"
            >
              <PlatformIcon platform={key} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[#2D0000]">{meta.label}</p>
                <StatusPill tone={connected ? 'success' : 'muted'} className="mt-0.5">
                  {connected ? 'Connected' : 'Not connected'}
                </StatusPill>
              </div>
              <ToggleSwitch
                checked={on}
                onChange={() => togglePlatform(key)}
                accent={meta.community ? 'sage' : 'maroon'}
                size="sm"
              />
            </li>
          )
        })}
      </ul>
      <Link to="/connect" className="btn-secondary mt-3 w-full py-2 text-center text-[11px]">
        Manage connections
      </Link>
    </ContentCard>
  )
}

function PlatformSettingsCard({ platforms, activePlatform, setActivePlatform, caption, setCaption }) {
  const enabled = PLATFORM_ORDER.filter((k) => platforms[k])
  const tabs = enabled.length ? enabled : PLATFORM_ORDER.slice(0, 4)
  const current = tabs.includes(activePlatform) ? activePlatform : tabs[0]

  return (
    <ContentCard className="mt-3 !p-3">
      <SectionTitle title="Platform-specific settings" description="Tune caption and options per network" />
      <div className="saas-tabs mt-3">
        {tabs.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setActivePlatform(key)}
            className={`saas-tab ${current === key ? 'saas-tab--active' : ''}`}
          >
            {PLATFORM_META[key]?.label || key}
          </button>
        ))}
      </div>
      <label className="mt-3 block">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-[#3a2424]">
          {PLATFORM_META[current]?.label} caption override
        </span>
        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          rows={3}
          placeholder="Leave blank to use the main post body"
          className="saas-input mt-1.5 w-full resize-none text-xs"
        />
      </label>
      {current === 'instagram' || current === 'facebook' ? (
        <ul className="mt-3 space-y-2 text-xs font-medium text-[#2D0000]">
          <li className="flex items-center justify-between rounded-lg bg-white/50 px-2.5 py-2">
            Post as Reels <StatusPill tone="muted">Optional</StatusPill>
          </li>
          <li className="flex items-center justify-between rounded-lg bg-white/50 px-2.5 py-2">
            Add first comment <StatusPill tone="accent">Ready</StatusPill>
          </li>
        </ul>
      ) : (
        <p className="mt-3 text-[11px] font-semibold text-[#2D0000]">
          Preview and schedule use the main body unless you add an override above.
        </p>
      )}
    </ContentCard>
  )
}

export default function ComposePage() {
  const post = usePostState()
  const app = useAppData()
  const location = useLocation()
  const [draftSaving, setDraftSaving] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [activeStep, setActiveStep] = useState('compose')
  const [settingsPlatform, setSettingsPlatform] = useState('instagram')
  const [platformCaption, setPlatformCaption] = useState('')

  const summary = useMemo(() => getConnectionSummary(app.apiConfig), [app.apiConfig])
  const enabledPlatforms = Object.values(post.state.platforms || {}).filter(Boolean).length
  const estimatedReach = enabledPlatforms ? `~${(enabledPlatforms * 3.1).toFixed(1)}K` : '—'

  useEffect(() => {
    app.requestNotificationPermission()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const draftId = location.state?.draftId
    if (!draftId) return
    const draft = app.getDraftById(draftId)
    if (draft) post.loadDraft(draft)
    window.history.replaceState({}, document.title)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state?.draftId])

  const handlePublishNow = async (state) => {
    const result = await app.publishNow(state)
    if (result?.ok && !result?.partial) post.resetComposer()
  }

  const handleScheduleSuccess = (updatedQueue) => {
    post.setScheduledAt(getNextScheduleSlot(updatedQueue, app.apiConfig?.defaults?.scheduleTime))
  }

  const handleSaveDraft = async () => {
    setDraftSaving(true)
    await new Promise((r) => setTimeout(r, 400))
    const result = app.saveDraft(post.state, post.editingDraftId)
    setDraftSaving(false)
    if (result?.ok && !post.editingDraftId) {
      post.setEditingDraftId(result.draft.id)
    }
  }

  const handleAddToQueue = async () => {
    post.setPublishMode('scheduled')
    if (!post.state.scheduledAt) {
      post.setScheduledAt(getNextScheduleSlot(app.queue, app.apiConfig?.defaults?.scheduleTime))
    }
    await handleSaveDraft()
  }

  useEffect(() => {
    const onKey = (e) => {
      const meta = e.metaKey || e.ctrlKey
      if (!meta) return
      if (e.key === 's') {
        e.preventDefault()
        if (!draftSaving) handleSaveDraft()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftSaving, post.state, post.editingDraftId])

  const editingTitle = post.editingDraftId ? app.getDraftById(post.editingDraftId)?.title : null

  const publishControlsProps = useMemo(
    () => ({
      state: post.state,
      status: app.publishStatus,
      queue: app.queue,
      setPublishMode: post.setPublishMode,
      setScheduledAt: post.setScheduledAt,
      setTimezone: post.setTimezone,
      setScheduleByDay: post.setScheduleByDay,
      setScheduleStartDate: post.setScheduleStartDate,
      setScheduleDayNum: post.setScheduleDayNum,
      publishNow: handlePublishNow,
      schedulePost: app.schedulePost,
      onScheduleSuccess: handleScheduleSuccess,
      onSaveDraft: handleSaveDraft,
      editingDraftId: post.editingDraftId,
      draftSaving,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [post.state, app.publishStatus, app.queue, post.editingDraftId, draftSaving],
  )

  useEffect(() => {
    if (post.state.publishMode === 'schedule' || post.state.publishMode === 'scheduled') {
      setActiveStep('schedule')
    }
  }, [post.state.publishMode])

  const scrollToTarget = (stepId, target) => {
    setActiveStep(stepId)
    if (stepId === 'preview') setShowPreview(true)
    const el = target ? document.querySelector(target) : null
    el?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
  }

  return (
    <PageShell>
      <PageHeader
        title={post.editingDraftId ? 'Edit Draft' : 'Compose'}
        subtitle="Create, preview, and publish across multiple platforms"
        action={
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" onClick={handleSaveDraft} className="btn-secondary px-3 py-1.5 text-[11px]" disabled={draftSaving}>
              {draftSaving ? 'Saving…' : 'Save Draft'}
            </button>
            <button type="button" onClick={() => post.resetComposer()} className="btn-secondary px-3 py-1.5 text-[11px]">
              Clear
            </button>
            <button
              type="button"
              onClick={() => setShowPreview((s) => !s)}
              className="btn-secondary px-2 py-1 text-[10px] lg:hidden"
            >
              {showPreview ? 'Hide preview' : 'Preview'}
            </button>
          </div>
        }
      />

      <ComposeStepper activeStep={activeStep} onSelect={scrollToTarget} />

      {post.editingDraftId && (
        <div className="saas-info-banner saas-info-banner--amber mb-3 flex shrink-0 items-center justify-between gap-2 py-2">
          <span className="draft-badge">Editing draft</span>
          <span className="truncate text-xs font-medium text-[#3a2424]">{editingTitle}</span>
          <Link to="/drafts" className="shrink-0 text-xs font-medium text-[#6d0808]">
            All drafts
          </Link>
        </div>
      )}

      <PageBody className="compose-design-grid min-h-0 min-w-0 flex-1">
        <PageScroll className="compose-platforms-aside min-w-0">
          <ComposePlatformsAside
            platforms={post.state.platforms}
            togglePlatform={post.togglePlatform}
            summary={summary}
          />
          <PlatformSettingsCard
            platforms={post.state.platforms}
            activePlatform={settingsPlatform}
            setActivePlatform={setSettingsPlatform}
            caption={platformCaption}
            setCaption={setPlatformCaption}
          />
        </PageScroll>

        <PageScroll className="min-w-0" id="compose-editor">
          <div className="compose-panel">
            <div className="compose-platforms-inline mb-3">
              <ComposePlatformsAside
                platforms={post.state.platforms}
                togglePlatform={post.togglePlatform}
                summary={summary}
              />
              <PlatformSettingsCard
                platforms={post.state.platforms}
                activePlatform={settingsPlatform}
                setActivePlatform={setSettingsPlatform}
                caption={platformCaption}
                setCaption={setPlatformCaption}
              />
            </div>
            <ComposerPanel
              state={post.state}
              setBody={post.setBody}
              addMediaFiles={post.addMediaFiles}
              removeMedia={post.removeMedia}
              setActiveMedia={post.setActiveMedia}
              clearMedia={post.clearMedia}
              setCropHint={post.setCropHint}
              toggleImageVisibility={post.toggleImageVisibility}
              replaceActiveMedia={post.replaceActiveMedia}
              togglePlatform={post.togglePlatform}
              addHashtag={post.addHashtag}
              removeHashtag={post.removeHashtag}
              toggleHashtagPlatform={post.toggleHashtagPlatform}
              setPublishMode={post.setPublishMode}
              setScheduledAt={post.setScheduledAt}
              setTimezone={post.setTimezone}
              setScheduleByDay={post.setScheduleByDay}
              setScheduleStartDate={post.setScheduleStartDate}
              setScheduleDayNum={post.setScheduleDayNum}
              setPoll={post.setPoll}
              hashtagCounts={post.hashtagCounts}
              getFullLength={post.getFullLength}
              publishStatus={app.publishStatus}
              publishNow={handlePublishNow}
              schedulePost={app.schedulePost}
              onScheduleSuccess={handleScheduleSuccess}
              onSaveDraft={handleSaveDraft}
              editingDraftId={post.editingDraftId}
              draftSaving={draftSaving}
              queue={app.queue}
              showQueue={false}
              hidePlatformSelector
              hidePublishControls
            />
          </div>
        </PageScroll>

        <PageScroll
          className={`min-w-0 ${showPreview ? 'block' : 'hidden'} min-[1100px]:block`}
          id="compose-preview"
        >
          <div className="compose-preview-panel space-y-3">
            <PreviewPanel state={post.state} compact />
            <ContentCard className="compose-publish-aside hidden xl:block !p-3" id="compose-publish">
              <SectionTitle title="Schedule & Publish" description="Finalize timing and send" />
              <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Publish mode">
                {[
                  { id: 'now', label: 'Publish Now' },
                  { id: 'scheduled', label: 'Schedule for Later' },
                  { id: 'queue', label: 'Add to Queue' },
                ].map((opt) => {
                  const active =
                    opt.id === 'queue'
                      ? false
                      : post.state.publishMode === opt.id ||
                        (opt.id === 'scheduled' &&
                          (post.state.publishMode === 'schedule' || post.state.publishMode === 'scheduled'))
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        if (opt.id === 'queue') handleAddToQueue()
                        else if (opt.id === 'scheduled') {
                          post.setPublishMode('scheduled')
                          if (!post.state.scheduledAt) {
                            post.setScheduledAt(
                              getNextScheduleSlot(app.queue, app.apiConfig?.defaults?.scheduleTime),
                            )
                          }
                        } else post.setPublishMode('now')
                      }}
                      className={`rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                        active ? 'bg-[#6d0808] text-[#eeead7]' : 'bg-[#eeead7] text-[#2D0000]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
              <div className="mt-3">
                <PublishControls {...publishControlsProps} chrome="fields" />
              </div>
              <div className="mt-3 flex items-center justify-between rounded-xl border border-[#757D6F]/20 bg-[#eeead7]/70 px-3 py-2">
                <span className="text-[11px] font-semibold text-[#2D0000]">Estimated reach</span>
                <span className="text-sm font-bold text-[#6d0808]">{estimatedReach}</span>
              </div>
              <button
                type="button"
                className="btn-primary mt-3 w-full py-3 text-sm"
                disabled={app.publishStatus === 'loading'}
                onClick={async () => {
                  if (
                    post.state.publishMode === 'scheduled' ||
                    post.state.publishMode === 'schedule'
                  ) {
                    const result = await app.schedulePost(post.state)
                    if (result?.ok) handleScheduleSuccess(result.queue)
                    return
                  }
                  await handlePublishNow(post.state)
                }}
              >
                {app.publishStatus === 'loading'
                  ? post.state.publishMode === 'scheduled' || post.state.publishMode === 'schedule'
                    ? 'Scheduling…'
                    : 'Publishing…'
                  : post.state.publishMode === 'scheduled' || post.state.publishMode === 'schedule'
                    ? `Schedule to ${enabledPlatforms || 0} platform${enabledPlatforms === 1 ? '' : 's'}`
                    : `Publish to ${enabledPlatforms || 0} platform${enabledPlatforms === 1 ? '' : 's'}`}
              </button>
            </ContentCard>
          </div>
        </PageScroll>
      </PageBody>
    </PageShell>
  )
}

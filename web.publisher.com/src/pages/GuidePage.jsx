import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import PageShell, { PageScroll, ContentCard, SectionTitle, StatusPill } from '../components/PageShell'
import { GuideAside, GuideHero, MediaPanel, ProgressCard } from '../components/guide/GuideChrome'
import { NavGlyph } from '../lib/navIcons'

const STORAGE_KEY = 'ps.setupGuide.step'

const STEPS = [
  {
    id: 'welcome',
    title: 'Welcome to Publisher Suite',
    blurb: 'See how one workspace publishes across your channels.',
    action: { to: '/overview', label: 'Open Overview' },
    nextLabel: 'Confirm your plan',
    need: ['An active workspace', 'A few minutes'],
    instructions: [
      'Open Overview to see the dashboard layout.',
      'Note the sidebar modules you will unlock with your plan.',
      'Keep this Setup Guide open while you walk through each step.',
      'Press Next when you are ready to confirm billing.',
    ],
  },
  {
    id: 'plan',
    title: 'Confirm your plan',
    blurb: 'Activate Starter, Growth, or Pro so Connect and publishing unlock.',
    action: { to: '/billing', label: 'Go to Billing' },
    nextLabel: 'Connect your accounts',
    need: ['Bank transfer details', 'Payment receipt if waiting review'],
    instructions: [
      'Open Billing and pick Starter, Growth, or Pro.',
      'Use the bank details shown for your transfer.',
      'Upload your receipt so the team can activate your plan.',
      'Return here once your plan shows as active.',
    ],
  },
  {
    id: 'connect',
    title: 'Connect your accounts',
    blurb: 'Link social, email, and marketplace accounts from Connect.',
    action: { to: '/connect', label: 'Go to Connect' },
    nextLabel: 'Set up your brand',
    need: [
      'Social media logins for the platforms you use',
      'Email account details (Gmail or SMTP)',
      'Marketplace account details (if selling)',
      'Permission to authorize OAuth apps',
    ],
    platforms: ['instagram', 'facebook', 'linkedin', 'youtube', 'threads', 'reddit', 'pinterest', 'gmail'],
    instructions: [
      'Go to Connect from the left menu.',
      'Choose the platform you want to connect.',
      'Authorize Publisher Suite in the OAuth window.',
      'Repeat for each channel you plan to publish to.',
    ],
  },
  {
    id: 'brand',
    title: 'Set up your brand',
    blurb: 'Lock voice, hashtags, and defaults before you publish at scale.',
    action: { to: '/compose', label: 'Open Compose' },
    nextLabel: 'Create your first post',
    need: ['Brand voice notes', 'Preferred hashtags', 'Logo or product images'],
    instructions: [
      'Open Compose and draft a short brand sample post.',
      'Add hashtags you reuse across channels.',
      'Attach a product or brand image if you have one.',
      'Save a draft so your tone is ready for the next step.',
    ],
  },
  {
    id: 'compose',
    title: 'Create your first post',
    blurb: 'Write once, preview per platform, then publish or schedule.',
    action: { to: '/compose', label: 'Open Compose' },
    nextLabel: 'Bulk schedule',
    need: ['At least one connected channel', 'Optional image'],
    instructions: [
      'Pick the platforms you connected.',
      'Write the caption and check each preview.',
      'Publish now or schedule a time.',
      'Confirm the post appears under Scheduled or Published.',
    ],
  },
  {
    id: 'bulk',
    title: 'Bulk schedule (optional)',
    blurb: 'Paste a content calendar and match images by day number.',
    action: { to: '/bulk', label: 'Open Bulk Upload' },
    nextLabel: 'Try AI Studio',
    need: ['Numbered captions', 'Matching image files'],
    instructions: [
      'Open Bulk Upload and paste your caption list.',
      'Drop images named to match day numbers.',
      'Review the generated schedule queue.',
      'Confirm to queue the batch.',
    ],
  },
  {
    id: 'ai',
    title: 'Try AI Studio',
    blurb: 'Generate channel-ready drafts from a topic. Nothing publishes until you approve.',
    action: { to: '/ai-studio', label: 'Open AI Studio' },
    nextLabel: null,
    need: ['AI credits on your plan', 'A topic or product angle'],
    instructions: [
      'Open AI Studio and enter a topic.',
      'Generate drafts for your connected channels.',
      'Edit anything that needs a human pass.',
      'Send approved copy into Compose when ready.',
    ],
  },
]

const RELATED_GUIDES = [
  { title: 'How to Connect Social Media Accounts', mins: '4:26', step: 2 },
  { title: 'Bank Transfer Billing Walkthrough', mins: '3:12', step: 1 },
  { title: 'Compose & Schedule Your First Post', mins: '5:01', step: 4 },
]

const QUICK_HELP = [
  { label: 'Troubleshoot connection issues', to: '/connect' },
  { label: 'Supported platforms & limits', to: '/guide' },
  { label: 'API keys & manual setup', to: '/api-config' },
]

function readStoredStep() {
  try {
    const n = Number(localStorage.getItem(STORAGE_KEY))
    if (Number.isInteger(n) && n >= 0 && n < STEPS.length) return n
  } catch {
    /* ignore */
  }
  return 2
}

export default function GuidePage() {
  const [step, setStep] = useState(readStoredStep)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(step))
    } catch {
      /* ignore */
    }
  }, [step])

  const current = STEPS[step]
  const doneCount = step
  const related = useMemo(() => RELATED_GUIDES, [])

  return (
    <PageShell>
      <PageHeader
        title="Setup Guide"
        subtitle="Get started, set up your accounts and make the most of Publisher Suite."
        icon={<NavGlyph name="guide" className="h-4 w-4" />}
      />

      <PageScroll className="space-y-4 pb-8">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_15rem]">
          <GuideHero onStart={() => setStep(0)} />
          <ProgressCard done={doneCount} total={STEPS.length} />
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[15.5rem_minmax(0,1fr)_16rem]">
          <ContentCard className="!p-3">
            <SectionTitle title="Steps" description="Jump to any step" />
            <ol className="mt-2 space-y-1">
              {STEPS.map((s, i) => {
                const active = i === step
                const done = i < step
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => setStep(i)}
                      className={`flex w-full items-start gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-2.5 text-left transition ${
                        active ? 'bg-[#6d0808]/10 ring-1 ring-[#6d0808]/20' : 'hover:bg-[#2D0000]/04'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                          done
                            ? 'bg-[#5a6b52] text-white'
                            : active
                              ? 'bg-[#6d0808] text-[#eeead7]'
                              : 'bg-[#eeead7] text-[#2D0000] ring-1 ring-[#757D6F]/25'
                        }`}
                      >
                        {done ? '✓' : i + 1}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-[#2D0000]">{s.title}</span>
                        {active ? (
                          <span className="mt-0.5 block text-[10px] leading-snug text-[#3a2424]">{s.blurb}</span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </ContentCard>

          <ContentCard>
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone="accent">
                Step {step + 1} of {STEPS.length}
              </StatusPill>
              <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#2D0000]">
                {current.title}
              </h2>
            </div>
            <p className="mt-2 text-sm text-[#3a2424]">{current.blurb}</p>

            <div className="mt-4">
              <MediaPanel step={current} />
            </div>

            <div className="mt-5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#3a2424]">Follow these steps</p>
              <ol className="mt-2 space-y-2">
                {current.instructions.map((line, idx) => (
                  <li key={line} className="flex gap-2.5 text-sm text-[#2D0000]">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#6d0808]/10 text-[10px] font-bold text-[#6d0808]">
                      {idx + 1}
                    </span>
                    <span className="leading-snug text-[#3a2424]">{line}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-[#757D6F]/15 pt-4">
              <Link to={current.action.to} className="btn-primary px-4 py-2 text-xs">
                {current.action.label} →
              </Link>
              <button
                type="button"
                className="btn-secondary px-3 py-2 text-xs"
                disabled={step === 0}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
              >
                ← Previous
              </button>
              <button
                type="button"
                className="btn-secondary px-3 py-2 text-xs"
                disabled={step >= STEPS.length - 1}
                onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              >
                {current.nextLabel ? `Next: ${current.nextLabel} →` : 'Done'}
              </button>
            </div>
          </ContentCard>

          <GuideAside need={current.need} related={related} onJump={setStep} quickHelp={QUICK_HELP} />
        </div>
      </PageScroll>
    </PageShell>
  )
}

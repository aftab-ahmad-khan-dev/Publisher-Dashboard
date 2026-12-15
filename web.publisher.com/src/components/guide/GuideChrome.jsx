import { Link } from 'react-router-dom'
import BrandLogo from '../BrandLogo'
import PlatformIcon from '../PlatformIcon'
import { ContentCard, SectionTitle } from '../PageShell'

export function GuideHero({ onStart }) {
  return (
    <ContentCard className="overflow-hidden !p-0">
      <div className="guide-hero on-dark relative flex min-h-[9.5rem] flex-col justify-between gap-4 overflow-hidden bg-gradient-to-br from-[#2D0000] via-[#6d0808] to-[#3a0a0a] px-5 py-5 text-[#eeead7] sm:flex-row sm:items-center sm:px-6">
        <div className="relative z-10 max-w-lg">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#eeead7]/65">Onboarding</p>
          <h2 className="guide-hero__title mt-1 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[#eeead7] sm:text-[1.7rem]">
            Get your Publisher Suite ready.
          </h2>
          <p className="mt-1.5 text-sm text-[#eeead7]/85">
            Seven short steps. Connect accounts, set your brand, and ship.
          </p>
          <button
            type="button"
            onClick={onStart}
            className="mt-4 inline-flex items-center rounded-full bg-[#eeead7] px-4 py-2 text-xs font-bold text-[#2D0000] transition hover:bg-white"
          >
            Start setup
          </button>
        </div>
        <div
          className="relative z-10 mx-auto flex h-28 w-40 shrink-0 items-center justify-center sm:mx-0 sm:h-32 sm:w-44"
          aria-hidden
        >
          <div className="absolute inset-2 rounded-2xl bg-[#eeead7]/10 ring-1 ring-[#eeead7]/20" />
          <div className="relative flex h-[4.5rem] w-[6.5rem] flex-col overflow-hidden rounded-xl bg-[#1a0000] shadow-lg ring-1 ring-[#eeead7]/25">
            <div className="flex h-4 items-center gap-1 bg-[#eeead7]/10 px-1.5">
              <span className="h-1 w-1 rounded-full bg-[#eeead7]/50" />
              <span className="h-1 w-1 rounded-full bg-[#eeead7]/35" />
              <span className="h-1 w-1 rounded-full bg-[#eeead7]/25" />
            </div>
            <div className="flex flex-1 items-center justify-center bg-gradient-to-b from-[#6d0808]/40 to-transparent">
              <BrandLogo className="h-9 w-9" />
            </div>
          </div>
          <span className="absolute -right-0.5 top-1 h-8 w-8 rounded-full bg-[#eeead7]/15 ring-1 ring-[#eeead7]/30" />
        </div>
        <div
          className="pointer-events-none absolute -right-8 -top-10 h-40 w-40 rounded-full bg-[#eeead7]/10 blur-2xl"
          aria-hidden
        />
      </div>
    </ContentCard>
  )
}

export function ProgressCard({ done, total }) {
  const pct = Math.round((done / total) * 100)
  return (
    <ContentCard className="flex h-full flex-col justify-center">
      <p className="text-[10px] font-bold uppercase tracking-wide text-[#3a2424]">Setup progress</p>
      <p className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-[#2D0000]">
        {done} of {total} <span className="text-base font-semibold text-[#3a2424]">completed</span>
      </p>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#2D0000]/08">
        <span className="block h-full rounded-full bg-[#6d0808] transition-[width] duration-300" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-[11px] font-semibold tabular-nums text-[#3a2424]">{pct}%</p>
    </ContentCard>
  )
}

export function MediaPanel({ step }) {
  return (
    <div className="guide-media on-dark overflow-hidden rounded-[var(--radius-md)] border border-[#757D6F]/20 bg-[#1a0505]">
      <div className="relative flex aspect-[16/9] max-h-64 flex-col items-center justify-center gap-4 px-4 py-6">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {(step.platforms || ['linkedin', 'instagram', 'facebook', 'gmail']).map((p) => (
            <span
              key={p}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#eeead7]/10 ring-1 ring-[#eeead7]/20"
            >
              <PlatformIcon platform={p} size="sm" />
            </span>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-[#eeead7]/25" />
          <BrandLogo className="h-10 w-10" />
          <span className="h-px w-8 bg-[#eeead7]/25" />
        </div>
        <p className="text-center text-[11px] font-semibold text-[#eeead7]/80">{step.title}</p>
      </div>
      <div className="flex items-center gap-3 border-t border-[#eeead7]/10 bg-black/30 px-3 py-2 text-[10px] font-semibold text-[#eeead7]/70">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#eeead7]/15 text-[#eeead7]">
          ▶
        </span>
        <span>0:00 / 3:24</span>
        <span className="ml-auto">Walkthrough preview</span>
      </div>
    </div>
  )
}

export function GuideAside({ need, related, onJump, quickHelp }) {
  return (
    <div className="space-y-3">
      <ContentCard>
        <SectionTitle title="What you'll need" />
        <ul className="mt-2 space-y-2">
          {(need || []).map((item) => (
            <li key={item} className="flex gap-2 text-xs font-medium leading-snug text-[#2D0000]">
              <span className="mt-0.5 text-[#5a6b52]" aria-hidden>
                ✓
              </span>
              {item}
            </li>
          ))}
        </ul>
      </ContentCard>

      <ContentCard>
        <div className="flex items-center justify-between gap-2">
          <SectionTitle title="Related guides" />
          <button type="button" className="text-[10px] font-bold text-[#6d0808]" onClick={() => onJump(0)}>
            View all
          </button>
        </div>
        <ul className="mt-2 space-y-2">
          {related.map((g) => (
            <li key={g.title}>
              <button
                type="button"
                className="flex w-full items-center gap-2.5 rounded-[var(--radius-sm)] px-1.5 py-1.5 text-left hover:bg-[#2D0000]/04"
                onClick={() => onJump(g.step)}
              >
                <span className="flex h-9 w-12 shrink-0 items-center justify-center rounded-md bg-[#2D0000] text-[9px] font-bold text-[#eeead7]">
                  ▶ {g.mins}
                </span>
                <span className="min-w-0 text-xs font-semibold leading-snug text-[#2D0000]">{g.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </ContentCard>

      <ContentCard>
        <SectionTitle title="Quick help" />
        <ul className="mt-2 space-y-1.5">
          {quickHelp.map((h) => (
            <li key={h.label}>
              <Link to={h.to} className="text-xs font-semibold text-[#6d0808] underline-offset-2 hover:underline">
                {h.label}
              </Link>
            </li>
          ))}
        </ul>
      </ContentCard>

      <ContentCard className="bg-[#6d0808]/[0.06] ring-1 ring-[#6d0808]/15">
        <p className="text-sm font-bold text-[#2D0000]">Still need help?</p>
        <p className="mt-1 text-xs text-[#3a2424]">Talk to support if a step is blocked.</p>
        <Link to="/contact" className="btn-primary mt-3 inline-flex px-3 py-2 text-xs">
          Contact support
        </Link>
      </ContentCard>
    </div>
  )
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Icon, Stars, TrustpilotMark, GoogleMark } from './LandingIcons'
import { LandingPlatformTile } from './LandingPlatforms'
import {
  PAINS,
  TESTIMONIALS,
  PLATFORM_SEO,
  PLATFORMS,
  COMPETITORS,
  FAQS,
  HOW_IT_WORKS,
} from './landingData'

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="overflow-hidden border-b border-[#757D6F]/25">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-4 py-4 text-left"
      >
        <span className="font-display text-[15px] font-bold text-[#2D0000]">{q}</span>
        <span className={`text-[#3a2424] transition-transform ${open ? 'rotate-180' : ''}`}>⌄</span>
      </button>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <p className="pb-4 text-sm leading-relaxed text-[#3a2424]">{a}</p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

export default function LandingProof() {
  return (
    <>
      <section className="border-y border-[#757D6F]/20 bg-[#eeead7]/50 py-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-10 gap-y-4 px-6 text-sm">
          <div className="flex items-center gap-2">
            <TrustpilotMark />
            <Stars size="text-xs" />
            <strong className="text-[#2D0000]">4.9</strong>
          </div>
          <div className="flex items-center gap-2">
            <GoogleMark />
            <Stars size="text-xs" />
            <strong className="text-[#2D0000]">4.8</strong>
          </div>
          <div className="flex items-center gap-2 text-[#3a2424]">
            <Icon name="shield" className="h-4 w-4 text-[#5a6b52]" /> Bank transfer · WhatsApp receipt
          </div>
          <div className="flex items-center gap-2 text-[#3a2424]">
            <Icon name="bolt" className="h-4 w-4 text-[#6d0808]" /> From $19.99/mo
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-24">
        <p className="text-center text-xs font-bold uppercase tracking-[0.12em] text-[#6d0808]">
          The old way is exhausting
        </p>
        <h2 className="font-display mx-auto mt-3 max-w-2xl text-center text-3xl font-extrabold tracking-tight text-[#2D0000] sm:text-4xl">
          Social tabs, store admin panels, and a spreadsheet for AI drafts.
        </h2>
        <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {PAINS.map((p) => (
            <div key={p.title} className="border-t border-[#757D6F]/25 pt-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#eeead7] text-[#2D0000]">
                <Icon name={p.icon} className="h-5 w-5" />
              </div>
              <h3 className="font-display mt-4 text-base font-bold text-[#2D0000]">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#3a2424]">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-24">
        <p className="text-center text-xs font-bold uppercase tracking-[0.12em] text-[#6d0808]">
          One tool, every network
        </p>
        <h2 className="font-display mx-auto mt-3 max-w-2xl text-center text-3xl font-extrabold tracking-tight text-[#2D0000] sm:text-4xl">
          A social scheduler for LinkedIn, Meta, YouTube, Reddit, Pinterest, Threads, and email.
        </h2>
        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {PLATFORM_SEO.map((row) => {
            const p = PLATFORMS.find((pl) => pl.key === row.key)
            return (
              <div key={row.key} className="flex gap-4 border-t border-[#757D6F]/20 pt-5">
                <LandingPlatformTile p={p} size="xl" />
                <div>
                  <h3 className="font-display text-base font-bold text-[#2D0000]">{row.h}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#3a2424]">{row.p}</p>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section id="reviews" className="mx-auto max-w-6xl px-6 py-24">
        <p className="text-center text-xs font-bold uppercase tracking-[0.12em] text-[#6d0808]">
          Social proof
        </p>
        <h2 className="font-display mx-auto mt-3 max-w-2xl text-center text-3xl font-extrabold tracking-tight text-[#2D0000] sm:text-4xl">
          Teams use Publisher Suite to ship content and catalog updates together.
        </h2>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <article key={t.name} className="flex flex-col border-t border-[#757D6F]/25 pt-5">
              <div className="flex items-center justify-between">
                <Stars />
                <span className="text-[11px] font-semibold text-[#3a2424]">
                  {t.source === 'trustpilot' ? (
                    <span className="text-[#00B67A]">Trustpilot</span>
                  ) : (
                    <span className="text-[#4285F4]">Google</span>
                  )}
                </span>
              </div>
              <p className="mt-4 flex-1 text-sm leading-relaxed text-[#3a2424]">&ldquo;{t.quote}&rdquo;</p>
              <div className="mt-5 flex items-center gap-3">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-full font-display text-xs font-bold text-[#eeead7]"
                  style={{ background: t.color }}
                >
                  {t.avatar}
                </span>
                <div>
                  <p className="text-[13px] font-bold text-[#2D0000]">{t.name}</p>
                  <p className="text-[11px] text-[#3a2424]">{t.role}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="compare" className="border-t border-[#757D6F]/20 bg-[#eeead7]/35 py-24">
        <div className="mx-auto max-w-3xl px-6">
          <p className="text-center text-xs font-bold uppercase tracking-[0.12em] text-[#6d0808]">
            How we compare
          </p>
          <h2 className="font-display mx-auto mt-3 max-w-2xl text-center text-3xl font-extrabold tracking-tight text-[#2D0000] sm:text-4xl">
            Scheduler, AI, and store sync without stacking three tools.
          </h2>
          <div className="mt-12 overflow-x-auto border-y border-[#757D6F]/25">
            <table className="w-full min-w-[360px] border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#757D6F]/25">
                  <th className="p-2.5 text-left font-medium text-[#3a2424] sm:p-4" />
                  {COMPETITORS.cols.map((c, i) => (
                    <th key={c} className="p-2.5 text-center sm:p-4">
                      {i === 0 ? (
                        <span className="rounded-md bg-[#6d0808] px-3 py-1 font-display text-xs font-bold text-[#eeead7]">
                          {c}
                        </span>
                      ) : (
                        <span className="font-display text-sm font-bold text-[#3a2424]">{c}</span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPETITORS.rows.map(([label, vals], r) => (
                  <tr key={label} className={r % 2 ? 'bg-[#eeead7]/40' : ''}>
                    <td className="p-2.5 text-left text-[#3a2424] sm:p-4">{label}</td>
                    {vals.map((v, ci) => (
                      <td
                        key={`${label}-${ci}`}
                        className={`p-2.5 text-center sm:p-4 ${ci === 0 ? 'bg-[#6d0808]/08' : ''}`}
                      >
                        {v ? (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#5a6b52]/15 text-[#5a6b52]">
                            <Icon name="check" className="h-4 w-4" />
                          </span>
                        ) : (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#eeead7] text-[#3a2424]">
                            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                            </svg>
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-center text-[11px] text-[#3a2424]">
            Comparison reflects typical entry-level plans and is for illustration.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-24">
        <p className="text-center text-xs font-bold uppercase tracking-[0.12em] text-[#6d0808]">How it works</p>
        <h2 className="font-display mt-3 text-center text-3xl font-extrabold tracking-tight text-[#2D0000] sm:text-4xl">
          Three steps to ship.
        </h2>
        <div className="mt-14 grid gap-10 sm:grid-cols-3">
          {HOW_IT_WORKS.map(([n, title, body]) => (
            <div key={n} className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#6d0808] font-display text-lg font-bold text-[#eeead7]">
                {n}
              </div>
              <h3 className="font-display mt-4 text-lg font-bold text-[#2D0000]">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#3a2424]">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-5xl px-6 py-24">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#6d0808]">Pricing</p>
          <h2 className="font-display mt-3 text-3xl font-extrabold text-[#2D0000] sm:text-4xl">
            $19.99 · $39.99 · $49.99
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm text-[#3a2424]">
            Starter for Compose and Bulk, Growth for Mail Box and Sales, Pro for the full platform including
            AI credits and Marketplace. Activate by bank transfer.
          </p>
        </div>
        <div className="mt-12 grid gap-8 border-t border-[#757D6F]/25 pt-10 sm:grid-cols-3">
          {[
            { name: 'Starter', price: '$19.99', detail: 'Compose + Bulk' },
            { name: 'Growth', price: '$39.99', detail: '+ Mail Box & Sales', hot: true },
            { name: 'Pro', price: '$49.99', detail: 'AI + Marketplace + full suite' },
          ].map((t) => (
            <div key={t.name} className="text-center sm:text-left">
              <p className={`text-sm font-semibold ${t.hot ? 'text-[#6d0808]' : 'text-[#3a2424]'}`}>{t.name}</p>
              <p className="font-display mt-2 text-3xl font-extrabold text-[#2D0000]">
                {t.price}
                <span className="text-sm font-medium text-[#3a2424]">/mo</span>
              </p>
              <p className="mt-2 text-xs text-[#3a2424]">{t.detail}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link
            to="/pricing"
            className="inline-flex rounded-md border border-[#757D6F]/30 px-5 py-2.5 text-sm font-semibold text-[#2D0000] transition hover:bg-[#eeead7]/60"
          >
            See pricing, banks and WhatsApp
          </Link>
        </div>
      </section>

      <section id="faq" className="border-t border-[#757D6F]/20 py-24">
        <div className="mx-auto max-w-2xl px-6">
          <h2 className="font-display text-center text-3xl font-extrabold tracking-tight text-[#2D0000] sm:text-4xl">
            Questions, answered.
          </h2>
          <div className="mt-12 flex flex-col">
            {FAQS.map((f) => (
              <FaqItem key={f.q} {...f} />
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-[#2D0000] px-6 py-28 text-center text-[#eeead7]">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#6d0808]/40 to-transparent" />
        <div className="relative">
          <h2 className="font-display mx-auto max-w-2xl text-3xl font-extrabold tracking-tight sm:text-5xl">
            Publish once. Create with AI. Sync your catalog.
          </h2>
          <Link
            to="/sign-up"
            className="mt-10 inline-flex items-center rounded-md bg-[#eeead7] px-9 py-4 font-display text-base font-bold text-[#2D0000] transition hover:bg-white"
          >
            Create your workspace
          </Link>
          <p className="mt-4 text-xs text-[#eeead7]/70">Bank transfer · WhatsApp receipt · From $19.99/mo</p>
        </div>
      </section>
    </>
  )
}

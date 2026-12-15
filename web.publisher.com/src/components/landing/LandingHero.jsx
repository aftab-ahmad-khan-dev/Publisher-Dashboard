import { Link } from 'react-router-dom'
import BrandLogo from '../BrandLogo'

/** Full-bleed brand-first hero: brand, one headline, one line, CTAs, dominant mark. */
export default function LandingHero() {
  return (
    <header className="landing-hero relative isolate overflow-hidden">
      <div className="absolute inset-0 bg-[#2D0000]" aria-hidden />
      <div
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_10%,rgba(109,8,8,0.95),transparent_55%),radial-gradient(ellipse_at_90%_80%,rgba(109,8,8,0.55),transparent_50%),linear-gradient(160deg,#3a0505_0%,#2D0000_45%,#140000_100%)]"
        aria-hidden
      />
      <img
        src="/brand-mark.png"
        alt=""
        width={720}
        height={720}
        decoding="async"
        draggable={false}
        aria-hidden
        className="pointer-events-none absolute -right-[18%] top-[8%] h-[min(78vh,40rem)] w-[min(78vh,40rem)] max-w-none select-none opacity-[0.22] sm:-right-[8%] sm:opacity-[0.28] lg:right-[-4%] lg:top-[4%]"
        style={{
          maskImage: 'radial-gradient(circle at center, black 42%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(circle at center, black 42%, transparent 72%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#2D0000] to-transparent"
        aria-hidden
      />

      <div
        data-hero
        className="relative mx-auto flex min-h-[min(92vh,46rem)] max-w-5xl flex-col justify-center px-6 pb-20 pt-28 sm:px-8 sm:pb-24 sm:pt-32"
      >
        <div className="landing-hero__copy max-w-2xl text-[#eeead7]">
          <div className="flex items-center gap-4">
            <BrandLogo className="h-16 w-16 sm:h-20 sm:w-20" />
            <p className="landing-hero__brand font-display text-3xl font-bold tracking-tight text-[#eeead7] sm:text-5xl">
              Publisher Suite
            </p>
          </div>

          <h1 className="landing-hero__title font-display mt-10 text-[2.4rem] font-extrabold leading-[1.05] tracking-tight text-[#eeead7] sm:text-5xl lg:text-[3.35rem]">
            Publish once. Create with AI. Sell everywhere.
          </h1>

          <p className="landing-hero__body mt-5 max-w-lg text-base leading-relaxed text-[#eeead7]/88 sm:text-lg">
            Social, AI Studio, and Marketplace in one workspace you control.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Link
              to="/sign-up"
              className="inline-flex items-center rounded-md bg-[#eeead7] px-6 py-3.5 font-display text-sm font-bold text-[#2D0000] transition hover:bg-white"
            >
              Start with a plan
            </Link>
            <Link
              to="/pricing"
              className="inline-flex items-center rounded-md border border-[#eeead7]/40 px-6 py-3.5 font-display text-sm font-bold text-[#eeead7] transition hover:border-[#eeead7]/75 hover:bg-[#eeead7]/10"
            >
              See pricing
            </Link>
          </div>
        </div>
      </div>
    </header>
  )
}

import { Icon } from './LandingIcons'
import { FEATURES, STATS } from './landingData'

export default function LandingFeatures() {
  return (
    <>
      <section className="border-y border-[#757D6F]/20 py-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-baseline justify-center gap-x-10 gap-y-4 px-6 sm:gap-x-14">
          {STATS.map(([n, l]) => (
            <div key={l} className="text-center">
              <p className="font-display text-3xl font-extrabold text-[#6d0808] sm:text-4xl">{n}</p>
              <p className="mt-1 text-xs font-semibold text-[#3a2424]">{l}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="mx-auto max-w-5xl px-6 py-24">
        <p className="text-center text-xs font-bold uppercase tracking-[0.12em] text-[#6d0808]">
          Everything included
        </p>
        <h2 className="font-display mx-auto mt-3 max-w-2xl text-center text-3xl font-extrabold tracking-tight text-[#2D0000] sm:text-4xl">
          Publish, AI, commerce, and growth in one product.
        </h2>
        <div className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="border-t border-[#757D6F]/25 pt-6">
              <div className="text-[#6d0808]">
                <Icon name={f.icon} className="h-5 w-5" />
              </div>
              <p className="mt-4 text-[10px] font-bold uppercase tracking-wide text-[#6d0808]">{f.tag}</p>
              <h3 className="font-display mt-1 text-lg font-bold text-[#2D0000]">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#3a2424]">{f.body}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}

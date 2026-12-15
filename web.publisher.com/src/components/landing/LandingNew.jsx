import { Link } from 'react-router-dom'

/** Spotlight bands for AI Studio + Marketplace. */
export default function LandingNew() {
  return (
    <section id="whats-new" className="border-y border-[#757D6F]/20 bg-[#2D0000] py-24 text-[#eeead7]">
      <div className="mx-auto max-w-5xl space-y-20 px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#eeead7]/70">What is new</p>
          <h2 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-[#eeead7] sm:text-4xl">
            AI Studio and Marketplace are live.
          </h2>
        </div>

        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#eeead7]/55">AI Studio</p>
            <h3 className="font-display mt-2 text-2xl font-bold text-[#eeead7] sm:text-[1.75rem]">
              Drafts, video scripts, and listing copy.
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-[#eeead7]/80 sm:text-base">
              Content Writer, Video Script, and Product Description run on credits. Review every idea, then
              approve into Compose. Nothing posts until you say so.
            </p>
            <Link
              to="/sign-up"
              className="mt-7 inline-flex rounded-md bg-[#eeead7] px-5 py-2.5 text-sm font-bold text-[#2D0000] transition hover:bg-white"
            >
              Try AI Studio
            </Link>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#eeead7]/55">Marketplace</p>
            <h3 className="font-display mt-2 text-2xl font-bold text-[#eeead7] sm:text-[1.75rem]">
              One catalog. Push to every store.
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-[#eeead7]/80 sm:text-base">
              Keep title, price, SKU, stock, and package size in Publisher Suite. Sync updates to the shops you
              connected without retyping inventory on each storefront.
            </p>
            <Link
              to="/sign-up"
              className="mt-7 inline-flex rounded-md border border-[#eeead7]/40 px-5 py-2.5 text-sm font-bold text-[#eeead7] transition hover:border-[#eeead7]/75 hover:bg-[#eeead7]/10"
            >
              Open Marketplace
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

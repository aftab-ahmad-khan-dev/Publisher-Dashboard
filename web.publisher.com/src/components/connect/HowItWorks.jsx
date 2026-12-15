import { FOCUS_RING } from './connectUi'

/** Expandable help: what you need, ordered steps, what it unlocks, a doc link. */
export default function HowItWorks({ id, help }) {
  if (!help) return null
  return (
    <div id={id} className="mt-3 rounded-[4px] border border-[#757D6F]/20 bg-[#eeead7]/45 p-3.5 text-[12.5px] leading-relaxed text-[#2D0000]">
      {help.needs?.length ? (
        <>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#3a2424]">What you need</p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {help.needs.map((n) => (
              <li key={n} className="rounded-full border border-[#757D6F]/25 bg-white px-2.5 py-0.5 text-[11px] font-medium">
                {n}
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {help.steps?.length ? (
        <>
          <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-[#3a2424]">Steps</p>
          <ol className="mt-1.5 space-y-1.5">
            {help.steps.map((s, i) => (
              <li key={s} className="flex gap-2.5">
                <span
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#6d0808] text-[10px] font-bold text-white"
                  aria-hidden
                >
                  {i + 1}
                </span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
        </>
      ) : null}

      {help.unlocks ? (
        <p className="mt-3">
          <span className="font-semibold">What it unlocks: </span>
          {help.unlocks}
        </p>
      ) : null}

      {help.note ? (
        <p className="mt-2 rounded-[4px] border border-amber-300/60 bg-amber-50 px-2.5 py-1.5 text-[11.5px] text-amber-900">
          {help.note}
        </p>
      ) : null}

      {help.docUrl ? (
        <a
          href={help.docUrl}
          target="_blank"
          rel="noreferrer"
          className={`mt-3 inline-flex rounded-sm text-[12px] font-semibold text-[#6d0808] hover:underline ${FOCUS_RING}`}
        >
          {help.docLabel || 'Documentation'} ↗<span className="sr-only"> (opens in a new tab)</span>
        </a>
      ) : null}
    </div>
  )
}

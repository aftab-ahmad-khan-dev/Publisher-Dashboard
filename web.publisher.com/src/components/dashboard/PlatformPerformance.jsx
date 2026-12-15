import PlatformIcon from '../PlatformIcon'

const ROWS = [
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'threads', label: 'Threads' },
  { id: 'reddit', label: 'Reddit' },
]

function tally(items = []) {
  const map = Object.fromEntries(ROWS.map((r) => [r.id, 0]))
  for (const item of items) {
    const list = Array.isArray(item?.platforms) ? item.platforms : []
    for (const raw of list) {
      const key = String(raw || '')
        .toLowerCase()
        .replace(/^meta_?/, '')
      if (key in map) map[key] += 1
      if (key === 'meta') {
        map.facebook += 1
        map.instagram += 1
      }
    }
  }
  return map
}

/** Design bottom-left: Reach vs Engagement grouped bars by platform. */
export default function PlatformPerformance({ queue = [], published = [], drafts = [] }) {
  const reach = tally([...published, ...queue])
  const engagement = tally(drafts)
  const max = Math.max(1, ...ROWS.map((r) => Math.max(reach[r.id] || 0, engagement[r.id] || 0)))
  const empty = ROWS.every((r) => !(reach[r.id] || engagement[r.id]))

  return (
    <section className="orbit-panel h-full">
      <div className="mb-1 flex items-start justify-between gap-2">
        <div>
          <h3 className="orbit-panel__title">Platform performance</h3>
          <p className="orbit-panel__desc">Reach vs engagement by network</p>
        </div>
        <div className="flex gap-3 text-[10px] font-semibold text-[#3a2424]">
          <span className="inline-flex items-center gap-1">
            <i className="h-2 w-2 rounded-sm bg-[#6d0808]" /> Reach
          </span>
          <span className="inline-flex items-center gap-1">
            <i className="h-2 w-2 rounded-sm bg-[#a86a64]" /> Engagement
          </span>
        </div>
      </div>

      {empty ? (
        <p className="py-10 text-center text-xs text-[#3a2424]">Publish or schedule to fill this chart.</p>
      ) : (
        <div className="mt-4 flex h-40 items-end justify-between gap-2">
          {ROWS.map((row) => {
            const r = reach[row.id] || 0
            const e = engagement[row.id] || 0
            return (
              <div key={row.id} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                <div className="flex h-28 w-full items-end justify-center gap-1">
                  <span
                    className="w-[38%] max-w-[18px] rounded-t bg-[#6d0808]"
                    style={{ height: `${Math.max(6, Math.round((r / max) * 100))}%` }}
                    title={`Reach ${r}`}
                  />
                  <span
                    className="w-[38%] max-w-[18px] rounded-t bg-[#a86a64]"
                    style={{ height: `${Math.max(6, Math.round((e / max) * 100))}%` }}
                    title={`Engagement ${e}`}
                  />
                </div>
                <PlatformIcon platform={row.id} size="xs" />
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

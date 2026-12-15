import { PLATFORM_META } from '../../lib/constants'
import PlatformIcon from '../PlatformIcon'
import { SectionTitle, StatusPill } from '../PageShell'
import { isPlatformConnected, platformKeys } from './bulkModel'

export default function BulkPlatforms({ platforms, apiConfig, onToggle, onSelectAll }) {
  const keys = platformKeys()
  const allOn = keys.length > 0 && keys.every((key) => platforms[key])

  return (
    <div className="bulk-platforms-card">
      <SectionTitle
        title="Select platforms"
        description="Publish to one or multiple platforms"
        action={
          <label className="flex cursor-pointer items-center gap-2 text-[11px] font-semibold text-[#2D0000]">
            <input
              type="checkbox"
              className="accent-[#6d0808]"
              checked={allOn}
              onChange={onSelectAll}
            />
            Select all
          </label>
        }
      />
      <ul className="mt-3 space-y-1.5">
        {keys.map((key) => {
          const meta = PLATFORM_META[key]
          const on = Boolean(platforms[key])
          const connected = isPlatformConnected(key, apiConfig)
          return (
            <li key={key}>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#2D0000]/8 bg-white px-2 py-1.5">
                <input
                  type="checkbox"
                  className="accent-[#6d0808]"
                  checked={on}
                  onChange={() => onToggle(key)}
                />
                <PlatformIcon platform={key} size="xs" />
                <span className="min-w-0 flex-1 truncate text-xs font-semibold text-[#2D0000]">
                  {meta?.label || key}
                </span>
                <StatusPill tone={connected ? 'success' : 'muted'} className="!py-0 !text-[9px]">
                  {connected ? 'Connected' : 'Not connected'}
                </StatusPill>
              </label>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

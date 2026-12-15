import PlatformIcon from '../PlatformIcon'
import { PLAN_META } from '../../lib/plans'

const PLATFORM_LABELS = {
  meta: 'Meta',
  linkedin: 'LinkedIn',
  reddit: 'Reddit',
  pinterest: 'Pinterest',
  threads: 'Threads',
  gmail: 'Gmail',
}

/** Shared focus ring for admin buttons (global CSS removes the default outline). */
export const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d0808]/45 focus-visible:ring-offset-1'

export function formatWhen(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  } catch {
    return '—'
  }
}

function StatPill({ label, value, accent }) {
  return (
    <div className="rounded-lg bg-white/[0.03] px-2.5 py-2 ring-1 ring-white/[0.06]">
      <p className="text-[10px] font-medium uppercase tracking-wider text-[#3a2424]">{label}</p>
      <p className={`mt-0.5 text-lg font-bold ${accent}`}>{value}</p>
    </div>
  )
}

export function planBadge(plan, status) {
  const name = PLAN_META[plan]?.name || plan || 'None'
  const tone =
    status === 'active'
      ? 'bg-[#5a6b52]/15 text-[#5a6b52]'
      : status === 'pending'
        ? 'bg-amber-500/15 text-amber-800'
        : status === 'rejected'
          ? 'bg-rose-500/15 text-rose-800'
          : 'bg-[#757D6F]/15 text-[#3a2424]'
  return (
    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${tone}`}>
      {name}
      {status && status !== 'active' ? ` · ${status}` : ''}
    </span>
  )
}

export function UserCard({ user, index }) {
  const connected = Object.entries(user.connections || {}).filter(([, on]) => on)
  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  const sub = user.subscription || {}

  return (
    <li className="saas-user-card" style={{ animationDelay: `${index * 40}ms` }}>
      <div className="border-b border-white/[0.06] bg-white/[0.02] px-4 py-4">
        <div className="flex items-start gap-3">
          {user.imageUrl ? (
            <img
              src={user.imageUrl}
              alt=""
              className="h-12 w-12 shrink-0 rounded-xl object-cover ring-2 ring-white/10"
            />
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-white/[0.08] text-sm font-bold text-zinc-200 ring-1 ring-white/10">
              {initials || '?'}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold text-white">{user.name}</p>
            <p className="truncate text-xs text-[#3a2424]">{user.email || 'No email'}</p>
            <p className="mt-1 truncate font-mono text-[10px] text-zinc-600">{user.workspaceId}</p>
          </div>
          {planBadge(sub.plan, sub.status)}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="grid grid-cols-3 gap-2">
          <StatPill label="Drafts" value={user.stats.drafts} accent="text-zinc-200" />
          <StatPill label="Scheduled" value={user.stats.scheduled} accent="text-amber-300" />
          <StatPill label="Published" value={user.stats.published} accent="text-emerald-300" />
        </div>

        <div>
          <p className="text-[10px] font-medium uppercase tracking-wider text-[#3a2424]">Connections</p>
          {connected.length === 0 ? (
            <p className="mt-2 text-xs text-zinc-600">No platforms configured yet</p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-2">
              {connected.map(([key]) => (
                <span
                  key={key}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.04] px-2 py-1 text-[10px] font-medium text-zinc-300 ring-1 ring-white/[0.06]"
                >
                  {key !== 'gmail' && key !== 'meta' ? (
                    <PlatformIcon platform={key} size="xs" />
                  ) : null}
                  {PLATFORM_LABELS[key] || key}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="mt-auto space-y-1.5 border-t border-white/[0.06] pt-3 text-[11px] text-[#3a2424]">
          <div className="flex justify-between gap-2">
            <span>Joined</span>
            <span className="text-[#3a2424]">{formatWhen(user.createdAt)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span>Last sign-in</span>
            <span className="text-[#3a2424]">{formatWhen(user.lastSignInAt)}</span>
          </div>
        </div>
      </div>
    </li>
  )
}

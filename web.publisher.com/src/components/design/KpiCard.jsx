/** Design-density KPI summary card (maroon theme). */
export default function KpiCard({
  label,
  value,
  hint,
  trend,
  icon,
  tone = 'default',
  className = '',
}) {
  const toneClass =
    tone === 'accent'
      ? 'kpi-card--design kpi-card--design-accent'
      : tone === 'soft'
        ? 'kpi-card--design kpi-card--design-soft'
        : 'kpi-card--design'

  return (
    <div className={`${toneClass} ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="kpi-card__label">{label}</p>
          <p className="kpi-card__value">{value}</p>
          {hint ? <p className="kpi-card__hint">{hint}</p> : null}
          {trend != null && trend !== '' ? (
            <p
              className={`mt-1.5 text-[11px] font-semibold tabular-nums ${
                Number(trend) >= 0 ? 'text-[#5a6b52]' : 'text-[#6d0808]'
              }`}
            >
              {Number(trend) >= 0 ? '+' : ''}
              {trend}%
            </p>
          ) : null}
        </div>
        {icon ? <div className="kpi-card__icon shrink-0">{icon}</div> : null}
      </div>
    </div>
  )
}

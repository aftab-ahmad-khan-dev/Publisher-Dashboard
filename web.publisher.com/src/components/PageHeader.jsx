/** Page title row with optional eyebrow, icon mark, actions, and KPI strip. */
export default function PageHeader({
  title,
  subtitle,
  eyebrow,
  icon,
  action,
  kpis,
  compact = true,
  className = '',
}) {
  return (
    <div className={`orbit-page-header shrink-0 ${className}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          {eyebrow ? <p className="orbit-page-header__eyebrow mb-1">{eyebrow}</p> : null}
          <div className="flex items-center gap-2.5">
            {icon ? <span className="orbit-page-header__mark shrink-0">{icon}</span> : null}
            <div className="min-w-0">
              <h1 className={`orbit-page-header__title ${compact ? 'orbit-page-header__title--sm' : ''}`}>
                {title}
              </h1>
              {subtitle ? (
                <p className="orbit-page-header__sub mt-0.5 line-clamp-2">{subtitle}</p>
              ) : null}
            </div>
          </div>
        </div>
        {action ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">
            {action}
          </div>
        ) : null}
      </div>
      {kpis ? <div className="orbit-page-header__kpis mt-4">{kpis}</div> : null}
    </div>
  )
}

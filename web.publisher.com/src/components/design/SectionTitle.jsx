export default function SectionTitle({ title, description, action, className = '' }) {
  return (
    <div className={`saas-section-header ${className}`}>
      <div className="min-w-0">
        {title ? <h2 className="saas-section-title">{title}</h2> : null}
        {description ? <p className="saas-section-desc">{description}</p> : null}
      </div>
      {action ? <div className="saas-section-action shrink-0">{action}</div> : null}
    </div>
  )
}

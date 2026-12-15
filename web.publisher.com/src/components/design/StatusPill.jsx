const TONES = {
  success: 'status-pill--success',
  warn: 'status-pill--warn',
  danger: 'status-pill--danger',
  muted: 'status-pill--muted',
  accent: 'status-pill--accent',
}

export default function StatusPill({ children, tone = 'muted', className = '' }) {
  return (
    <span className={`status-pill ${TONES[tone] || TONES.muted} ${className}`}>
      {children}
    </span>
  )
}

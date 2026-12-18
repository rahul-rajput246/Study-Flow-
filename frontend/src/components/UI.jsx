export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 sf-muted">
      <div className="spinner-border text-primary mb-2" role="status" />
      <span className="small">{label}</span>
    </div>
  )
}

export function EmptyState({ icon = 'bi-inbox', title, description, action }) {
  return (
    <div className="sf-empty">
      <div className="sf-empty-icon">
        <i className={`bi ${icon}`} />
      </div>
      <h6 className="fw-semibold mb-1">{title}</h6>
      {description && <p className="small mb-3">{description}</p>}
      {action}
    </div>
  )
}

export function StatCard({ icon, iconBg = 'rgba(79,70,229,0.12)', iconColor = '#4f46e5', label, value, subtitle }) {
  return (
    <div
      className="sf-card sf-card-hover sf-stat-card p-3 p-sm-4 h-100 d-flex align-items-center gap-3"
      style={{ '--stat-accent': iconColor }}
    >
      <div className="sf-stat-icon" style={{ background: iconBg, color: iconColor }}>
        <i className={`bi ${icon}`} />
      </div>
      <div className="min-w-0">
        <div className="small sf-muted fw-medium">{label}</div>
        <div className="fs-3 fw-bold lh-sm text-truncate sf-display">{value}</div>
        {subtitle && <div className="small sf-muted">{subtitle}</div>}
      </div>
    </div>
  )
}

const PRIORITY_STYLE = {
  low: 'secondary',
  medium: 'warning',
  high: 'danger',
}

export function PriorityBadge({ priority }) {
  const key = String(priority || 'medium').toLowerCase()
  const cls = PRIORITY_STYLE[key] || 'secondary'
  return <span className={`badge text-bg-${cls} bg-opacity-75 text-capitalize`}>{key}</span>
}

const STATUS_META = {
  active: { cls: 'success', label: 'Active' },
  archived: { cls: 'secondary', label: 'Archived' },
  not_started: { cls: 'secondary', label: 'Not Started' },
  in_progress: { cls: 'info', label: 'In Progress' },
  completed: { cls: 'success', label: 'Completed' },
  pending: { cls: 'warning', label: 'Pending' },
  planned: { cls: 'primary', label: 'Planned' },
  missed: { cls: 'danger', label: 'Missed' },
  cancelled: { cls: 'secondary', label: 'Cancelled' },
  running: { cls: 'success', label: 'Running' },
  paused: { cls: 'warning', label: 'Paused' },
  abandoned: { cls: 'secondary', label: 'Abandoned' },
}

export function StatusBadge({ status }) {
  const m = STATUS_META[status] || { cls: 'secondary', label: String(status || '').replace('_', ' ') }
  return <span className={`badge text-bg-${m.cls} bg-opacity-75`}>{m.label}</span>
}

export function ConfirmModal({ open, title, message, confirmLabel = 'Delete', variant = 'danger', onConfirm, onCancel, busy = false }) {
  if (!open) return null
  return (
    <div className="modal d-block" tabIndex="-1" style={{ background: 'rgba(0,0,0,0.5)' }} role="dialog" aria-modal="true">
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title fw-semibold">{title}</h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={onCancel} />
          </div>
          <div className="modal-body">
            <p className="mb-0 sf-muted">{message}</p>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-sf-subtle" onClick={onCancel} disabled={busy}>
              Cancel
            </button>
            <button type="button" className={`btn btn-${variant}`} onClick={onConfirm} disabled={busy}>
              {busy ? 'Working...' : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export function formatMinutes(mins = 0) {
  const m = Math.max(0, Math.round(Number(mins) || 0))
  const h = Math.floor(m / 60)
  const r = m % 60
  if (h === 0) return `${r}m`
  if (r === 0) return `${h}h`
  return `${h}h ${r}m`
}

export function formatSeconds(secs = 0) {
  const s = Math.max(0, Math.floor(Number(secs) || 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return [h, m, sec].map((v) => String(v).padStart(2, '0')).join(':')
}

export function toLocalDateStr(d = new Date()) {
  const dt = d instanceof Date ? d : new Date(d)
  const y = dt.getFullYear()
  const m = String(dt.getMonth() + 1).padStart(2, '0')
  const day = String(dt.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function formatDateShort(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

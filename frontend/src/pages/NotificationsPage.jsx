import { useCallback, useEffect, useState } from 'react'
import api, { extractErrorMessage } from '../api/client'
import { EmptyState, formatDateShort, LoadingSpinner } from '../components/UI'
import { useToast } from '../context/ToastContext'

export default function NotificationsPage() {
  const toast = useToast()
  const [items, setItems] = useState([])
  const [prefs, setPrefs] = useState(null)
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [nRes, pRes] = await Promise.all([
        api.get(`/notifications${unreadOnly ? '?unread_only=1' : ''}`),
        api.get('/notification-preferences'),
      ])
      setItems(nRes.data.data || [])
      setPrefs(pRes.data.data)
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load notifications.'))
    } finally {
      setLoading(false)
    }
  }, [unreadOnly, toast])

  useEffect(() => {
    load()
  }, [load])

  const markRead = async (id) => {
    await api.post(`/notifications/${id}/read`)
    load()
  }

  const markAllRead = async () => {
    await api.post('/notifications/read-all')
    toast.success('All notifications marked read.')
    load()
  }

  const remove = async (id) => {
    await api.delete(`/notifications/${id}`)
    load()
  }

  const savePrefs = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.put('/notification-preferences', prefs)
      toast.success('Preferences saved.')
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div>
          <h3 className="fw-bold mb-0">Notifications &amp; Reminders</h3>
          <p className="small sf-muted mb-0">Stay informed about upcoming schedules, task deadlines, and earned badges.</p>
        </div>
        <div className="d-flex gap-2">
          <button type="button" className={`btn btn-sm ${unreadOnly ? 'btn-sf-primary' : 'btn-sf-subtle'}`} onClick={() => setUnreadOnly(!unreadOnly)}>
            Unread only
          </button>
          <button type="button" className="btn btn-sm btn-sf-subtle" onClick={markAllRead}>
            Mark all read
          </button>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="sf-card p-3">
            {loading ? (
              <LoadingSpinner />
            ) : items.length === 0 ? (
              <EmptyState icon="bi-bell-slash" title="All caught up" description="You have no notifications matching this filter." />
            ) : (
              <ul className="list-group list-group-flush">
                {items.map((n) => (
                  <li
                    key={n.id}
                    className={`list-group-item bg-transparent d-flex justify-content-between align-items-start gap-3 ${!n.read_at ? 'fw-semibold' : 'opacity-75'}`}
                    style={{ borderColor: 'var(--sf-border)', color: 'var(--sf-text)' }}
                  >
                    <div>
                      <div className="small">
                        {!n.read_at && <span className="badge bg-primary me-2">New</span>}
                        {n.title}
                      </div>
                      {n.body && <div className="small sf-muted fw-normal">{n.body}</div>}
                      <div className="sf-muted fw-normal" style={{ fontSize: '0.72rem' }}>{formatDateShort(n.created_at)}</div>
                    </div>
                    <div className="d-flex gap-1">
                      {!n.read_at && (
                        <button type="button" className="btn btn-sm btn-sf-subtle" onClick={() => markRead(n.id)} title="Mark read">
                          <i className="bi bi-check2" />
                        </button>
                      )}
                      <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => remove(n.id)} title="Delete">
                        <i className="bi bi-trash" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="col-lg-4">
          {prefs && (
            <form className="sf-card p-4" onSubmit={savePrefs}>
              <h5 className="fw-semibold mb-3">Reminder Preferences</h5>
              {[
                ['in_app_enabled', 'In-app notifications'],
                ['email_enabled', 'Email reminders (future/SMTP)'],
                ['schedule_reminders', 'Upcoming schedule reminders'],
                ['task_due_reminders', 'Task deadline reminders'],
                ['daily_goal_reminders', 'Daily goal reminders'],
              ].map(([key, label]) => (
                <div key={key} className="form-check form-switch mb-2">
                  <input
                    id={key}
                    type="checkbox"
                    className="form-check-input"
                    checked={Boolean(prefs[key])}
                    onChange={(e) => setPrefs({ ...prefs, [key]: e.target.checked })}
                  />
                  <label className="form-check-label small" htmlFor={key}>{label}</label>
                </div>
              ))}
              <div className="mt-3 mb-2">
                <label className="form-label small fw-medium">Lead time (minutes before)</label>
                <input type="number" min="0" max="180" className="form-control form-control-sm" value={prefs.reminder_lead_minutes} onChange={(e) => setPrefs({ ...prefs, reminder_lead_minutes: Number(e.target.value) })} />
              </div>
              <div className="mb-3">
                <label className="form-label small fw-medium">Daily reminder time</label>
                <input type="time" className="form-control form-control-sm" value={prefs.daily_reminder_time} onChange={(e) => setPrefs({ ...prefs, daily_reminder_time: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-sf-primary btn-sm w-100" disabled={saving}>
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

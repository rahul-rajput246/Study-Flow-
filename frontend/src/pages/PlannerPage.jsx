import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { extractErrorMessage } from '../api/client'
import { ConfirmModal, EmptyState, LoadingSpinner, PriorityBadge, StatusBadge } from '../components/UI'
import { useToast } from '../context/ToastContext'

const EMPTY_FORM = {
  title: '',
  subject_id: '',
  topic_id: '',
  scheduled_date: new Date().toISOString().slice(0, 10),
  start_time: '09:00',
  end_time: '10:00',
  priority: 'medium',
  reminder_minutes_before: 15,
  notes: '',
}

export default function PlannerPage() {
  const toast = useToast()
  const [schedules, setSchedules] = useState([])
  const [subjects, setSubjects] = useState([])
  const [topics, setTopics] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('week')
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10))
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [busy, setBusy] = useState(false)

  const getRange = useCallback(() => {
    const d = new Date(`${selectedDate}T00:00:00`)
    if (view === 'day') return { from: selectedDate, to: selectedDate }
    if (view === 'month') {
      const start = new Date(d.getFullYear(), d.getMonth(), 1)
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0)
      return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) }
    }
    const day = d.getDay() || 7
    const start = new Date(d)
    start.setDate(d.getDate() - (day - 1))
    const end = new Date(start)
    end.setDate(start.getDate() + 6)
    return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) }
  }, [selectedDate, view])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { from, to } = getRange()
      const [schRes, subRes, topRes] = await Promise.all([
        api.get(`/schedules?from=${from}&to=${to}`),
        api.get('/subjects'),
        api.get('/topics'),
      ])
      setSchedules(schRes.data.data || [])
      setSubjects(subRes.data.data || [])
      setTopics(topRes.data.data || [])
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load planner.'))
    } finally {
      setLoading(false)
    }
  }, [getRange, toast])

  useEffect(() => {
    load()
  }, [load])

  const filteredTopics = form.subject_id
    ? topics.filter((t) => String(t.subject_id) === String(form.subject_id))
    : topics

  const openCreate = () => {
    setEditing(null)
    setForm({ ...EMPTY_FORM, scheduled_date: selectedDate })
    setModalOpen(true)
  }

  const openEdit = (sch) => {
    setEditing(sch)
    const st = new Date(sch.start_at)
    const en = new Date(sch.end_at)
    const hhmm = (dt) => `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`
    setForm({
      title: sch.title,
      subject_id: sch.subject_id || '',
      topic_id: sch.topic_id || '',
      scheduled_date: sch.scheduled_date,
      start_time: hhmm(st),
      end_time: hhmm(en),
      priority: sch.priority,
      reminder_minutes_before: sch.reminder_minutes_before ?? 15,
      notes: sch.notes || '',
    })
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setBusy(true)
    const payload = {
      ...form,
      subject_id: form.subject_id ? Number(form.subject_id) : null,
      topic_id: form.topic_id ? Number(form.topic_id) : null,
    }
    try {
      if (editing) {
        await api.put(`/schedules/${editing.id}`, payload)
        toast.success('Schedule updated.')
      } else {
        await api.post('/schedules', payload)
        toast.success('Study block scheduled.')
      }
      setModalOpen(false)
      load()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const updateStatus = async (sch, status) => {
    try {
      await api.put(`/schedules/${sch.id}`, { status })
      toast.info(`Marked as ${status}.`)
      load()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setBusy(true)
    try {
      await api.delete(`/schedules/${deleteTarget.id}`)
      toast.info('Schedule removed.')
      setDeleteTarget(null)
      load()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div>
          <h3 className="fw-bold mb-0">Study Planner</h3>
          <p className="small sf-muted mb-0">Schedule focused study blocks and compare planned vs. actual effort.</p>
        </div>
        <button type="button" className="btn btn-sf-primary" onClick={openCreate}>
          <i className="bi bi-calendar-plus me-1" /> Schedule Block
        </button>
      </div>

      <div className="sf-card p-3 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div className="btn-group btn-group-sm">
          {['day', 'week', 'month'].map((v) => (
            <button key={v} type="button" className={`btn ${view === v ? 'btn-sf-primary' : 'btn-sf-subtle'} text-capitalize`} onClick={() => setView(v)}>
              {v}
            </button>
          ))}
        </div>
        <input
          type="date"
          className="form-control form-control-sm"
          style={{ maxWidth: 180 }}
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
        />
      </div>

      {loading ? (
        <LoadingSpinner label="Loading schedules..." />
      ) : schedules.length === 0 ? (
        <div className="sf-card">
          <EmptyState
            icon="bi-calendar2-week"
            title="No study sessions scheduled"
            description="Plan your next focus block in this range so you stay intentional."
            action={<button type="button" className="btn btn-sf-primary" onClick={openCreate}>Schedule Session</button>}
          />
        </div>
      ) : (
        <div className="row g-3">
          {schedules.map((sch) => (
            <div key={sch.id} className="col-md-6 col-xl-4">
              <div className="sf-card p-3 h-100 d-flex flex-column">
                <div className="d-flex justify-content-between align-items-start mb-2">
                  <div className="d-flex align-items-center gap-2 min-w-0">
                    <span className="sf-color-dot" style={{ background: sch.subject?.color || '#64748b' }} />
                    <strong className="text-truncate">{sch.title}</strong>
                  </div>
                  <StatusBadge status={sch.status} />
                </div>
                <div className="small sf-muted mb-2">
                  <i className="bi bi-calendar3 me-1" />{sch.scheduled_date} · {sch.planned_minutes}m
                </div>
                <div className="d-flex gap-2 mb-2 flex-wrap">
                  <PriorityBadge priority={sch.priority} />
                  {sch.subject && <span className="badge text-bg-light text-dark">{sch.subject.name}</span>}
                  {sch.topic && <span className="small sf-muted">{sch.topic.title}</span>}
                </div>
                {sch.notes && <p className="small sf-muted mb-3">{sch.notes}</p>}
                <div className="mt-auto pt-2 border-top d-flex flex-wrap gap-1 justify-content-between" style={{ borderColor: 'var(--sf-border)' }}>
                  {sch.status === 'planned' ? (
                    <Link to={`/timer?schedule_id=${sch.id}&subject_id=${sch.subject_id || ''}&topic_id=${sch.topic_id || ''}&minutes=${sch.planned_minutes}`} className="btn btn-sm btn-sf-primary">
                      <i className="bi bi-play-fill me-1" /> Start
                    </Link>
                  ) : <span />}
                  <div className="d-flex gap-1">
                    {sch.status === 'planned' && (
                      <>
                        <button type="button" className="btn btn-sm btn-outline-success" title="Mark Completed" onClick={() => updateStatus(sch, 'completed')}><i className="bi bi-check-lg" /></button>
                        <button type="button" className="btn btn-sm btn-outline-secondary" title="Cancel" onClick={() => updateStatus(sch, 'cancelled')}><i className="bi bi-x-lg" /></button>
                      </>
                    )}
                    <button type="button" className="btn btn-sm btn-sf-subtle" onClick={() => openEdit(sch)}><i className="bi bi-pencil" /></button>
                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setDeleteTarget(sch)}><i className="bi bi-trash" /></button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="modal d-block" tabIndex="-1" style={{ background: 'rgba(0,0,0,0.5)' }} role="dialog" aria-modal="true">
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content" onSubmit={handleSave}>
              <div className="modal-header">
                <h5 className="modal-title fw-semibold">{editing ? 'Reschedule Study Block' : 'Schedule Study Block'}</h5>
                <button type="button" className="btn-close" onClick={() => setModalOpen(false)} />
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label small fw-medium">Session title</label>
                  <input type="text" className="form-control" required placeholder="e.g., Practice Recursion Problems" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                </div>
                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label className="form-label small fw-medium">Subject</label>
                    <select className="form-select" value={form.subject_id} onChange={(e) => setForm({ ...form, subject_id: e.target.value, topic_id: '' })}>
                      <option value="">None</option>
                      {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label small fw-medium">Topic</label>
                    <select className="form-select" value={form.topic_id} onChange={(e) => setForm({ ...form, topic_id: e.target.value })}>
                      <option value="">None</option>
                      {filteredTopics.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
                    </select>
                  </div>
                </div>
                <div className="row g-2 mb-3">
                  <div className="col-4">
                    <label className="form-label small fw-medium">Date</label>
                    <input type="date" className="form-control" required value={form.scheduled_date} onChange={(e) => setForm({ ...form, scheduled_date: e.target.value })} />
                  </div>
                  <div className="col-4">
                    <label className="form-label small fw-medium">Start</label>
                    <input type="time" className="form-control" required value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} />
                  </div>
                  <div className="col-4">
                    <label className="form-label small fw-medium">End</label>
                    <input type="time" className="form-control" required value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} />
                  </div>
                </div>
                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label className="form-label small fw-medium">Priority</label>
                    <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label small fw-medium">Reminder (min before)</label>
                    <input type="number" min="0" max="180" className="form-control" value={form.reminder_minutes_before} onChange={(e) => setForm({ ...form, reminder_minutes_before: Number(e.target.value) })} />
                  </div>
                </div>
                <div>
                  <label className="form-label small fw-medium">Notes</label>
                  <textarea rows={2} className="form-control" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-sf-subtle" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-sf-primary" disabled={busy}>Save Schedule</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Schedule?"
        message={`Remove "${deleteTarget?.title}"? Completed study sessions linked to it are never erased.`}
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}

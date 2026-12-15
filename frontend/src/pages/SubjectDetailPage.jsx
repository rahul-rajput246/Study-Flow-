import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { extractErrorMessage } from '../api/client'
import { ConfirmModal, EmptyState, formatMinutes, LoadingSpinner, PriorityBadge, StatusBadge } from '../components/UI'
import { useToast } from '../context/ToastContext'

const EMPTY_TOPIC = { title: '', description: '', priority: 'medium', status: 'not_started', estimated_minutes: 60, progress_percent: 0 }

export default function SubjectDetailPage() {
  const { id } = useParams()
  const toast = useToast()
  const [subject, setSubject] = useState(null)
  const [topics, setTopics] = useState([])
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_TOPIC)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [sRes, tRes] = await Promise.all([
        api.get(`/subjects/${id}`),
        api.get(`/subjects/${id}/topics`),
      ])
      setSubject(sRes.data.data)
      setSessions(sRes.data.meta?.recent_sessions || [])
      setTopics(tRes.data.data || [])
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load subject.'))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_TOPIC)
    setModalOpen(true)
  }

  const openEdit = (t) => {
    setEditing(t)
    setForm({
      title: t.title,
      description: t.description || '',
      priority: t.priority,
      status: t.status,
      estimated_minutes: t.estimated_minutes,
      progress_percent: t.progress_percent,
    })
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      if (editing) {
        await api.put(`/topics/${editing.id}`, form)
        toast.success('Topic updated.')
      } else {
        await api.post('/topics', { ...form, subject_id: Number(id) })
        toast.success('Topic added.')
      }
      setModalOpen(false)
      load()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const quickStatus = async (topic, status) => {
    try {
      await api.put(`/topics/${topic.id}`, { status })
      toast.success(status === 'completed' ? 'Topic completed!' : 'Topic status updated.')
      load()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setBusy(true)
    try {
      await api.delete(`/topics/${deleteTarget.id}`)
      toast.info('Topic removed.')
      setDeleteTarget(null)
      load()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <LoadingSpinner />
  if (error || !subject) return <div className="alert alert-danger">{error || 'Subject not found.'}</div>

  return (
    <div>
      <div className="mb-3">
        <Link to="/subjects" className="small text-decoration-none sf-muted">
          <i className="bi bi-arrow-left me-1" /> Back to Subjects
        </Link>
      </div>

      <div className="sf-card p-4 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div className="d-flex align-items-center gap-3">
          <div className="sf-stat-icon" style={{ background: `${subject.color}22`, color: subject.color, width: 52, height: 52, fontSize: '1.5rem' }}>
            <i className={`bi ${subject.icon || 'bi-book'}`} />
          </div>
          <div>
            <h3 className="fw-bold mb-0">{subject.name}</h3>
            <p className="small sf-muted mb-0">{subject.description || 'Track topics and study history here.'}</p>
          </div>
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <span className="badge text-bg-secondary bg-opacity-75 px-3 py-2">
            {subject.progress_percent}% Complete
          </span>
          <span className="badge text-bg-primary bg-opacity-75 px-3 py-2">
            {formatMinutes(subject.total_study_minutes)} Studied
          </span>
          <Link to={`/timer?subject_id=${subject.id}`} className="btn btn-sm btn-sf-subtle">
            <i className="bi bi-play-fill me-1" /> Study Now
          </Link>
          <button type="button" className="btn btn-sm btn-sf-primary" onClick={openCreate}>
            <i className="bi bi-plus-lg me-1" /> Add Topic
          </button>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="sf-card p-3">
            <h5 className="fw-semibold px-2 pt-2 mb-3">Topics ({topics.length})</h5>
            {topics.length === 0 ? (
              <EmptyState
                icon="bi-layers"
                title="No topics yet"
                description="Break this subject down into bite-sized learnable topics."
                action={<button type="button" className="btn btn-sm btn-sf-primary" onClick={openCreate}>Add First Topic</button>}
              />
            ) : (
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <thead>
                    <tr className="small sf-muted">
                      <th>Topic</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Time (Est/Act)</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topics.map((t) => (
                      <tr key={t.id}>
                        <td>
                          <Link to={`/topics/${t.id}`} className="fw-medium text-decoration-none" style={{ color: 'var(--sf-text)' }}>
                            {t.title}
                          </Link>
                          <div className="progress mt-1" style={{ height: 4, maxWidth: 160 }}>
                            <div className="progress-bar" style={{ width: `${t.progress_percent}%`, background: subject.color }} />
                          </div>
                        </td>
                        <td><PriorityBadge priority={t.priority} /></td>
                        <td><StatusBadge status={t.status} /></td>
                        <td className="small sf-muted">{formatMinutes(t.estimated_minutes)} / {formatMinutes(t.actual_minutes)}</td>
                        <td className="text-end text-nowrap">
                          {t.status !== 'completed' ? (
                            <button type="button" className="btn btn-sm btn-outline-success me-1" title="Mark completed" onClick={() => quickStatus(t, 'completed')}>
                              <i className="bi bi-check-lg" />
                            </button>
                          ) : (
                            <button type="button" className="btn btn-sm btn-sf-subtle me-1" title="Reopen" onClick={() => quickStatus(t, 'in_progress')}>
                              <i className="bi bi-arrow-counterclockwise" />
                            </button>
                          )}
                          <button type="button" className="btn btn-sm btn-sf-subtle me-1" onClick={() => openEdit(t)}>
                            <i className="bi bi-pencil" />
                          </button>
                          <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setDeleteTarget(t)}>
                            <i className="bi bi-trash" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-4">
          <div className="sf-card p-3">
            <h6 className="fw-semibold px-2 pt-2 mb-3">Recent Study History</h6>
            {sessions.length === 0 ? (
              <p className="small sf-muted px-2 mb-2">No completed sessions recorded for this subject yet.</p>
            ) : (
              <ul className="list-group list-group-flush">
                {sessions.map((s) => (
                  <li key={s.id} className="list-group-item bg-transparent px-2 d-flex justify-content-between align-items-center" style={{ borderColor: 'var(--sf-border)', color: 'var(--sf-text)' }}>
                    <div className="min-w-0">
                      <div className="small fw-medium text-truncate">{s.topic_title || 'General study'}</div>
                      <div className="sf-muted" style={{ fontSize: '0.75rem' }}>{s.study_date} · {s.mode}</div>
                    </div>
                    <span className="badge text-bg-primary bg-opacity-75">{Math.max(1, Math.round(s.actual_seconds / 60))}m</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="modal d-block" tabIndex="-1" style={{ background: 'rgba(0,0,0,0.5)' }} role="dialog" aria-modal="true">
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content" onSubmit={handleSave}>
              <div className="modal-header">
                <h5 className="modal-title fw-semibold">{editing ? 'Edit Topic' : 'Add Topic'}</h5>
                <button type="button" className="btn-close" onClick={() => setModalOpen(false)} />
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label small fw-medium">Topic title</label>
                  <input type="text" className="form-control" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-medium">Description</label>
                  <textarea rows={2} className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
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
                    <label className="form-label small fw-medium">Status</label>
                    <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      <option value="not_started">Not Started</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                </div>
                <div className="row g-2">
                  <div className="col-6">
                    <label className="form-label small fw-medium">Estimated minutes</label>
                    <input type="number" min="0" className="form-control" value={form.estimated_minutes} onChange={(e) => setForm({ ...form, estimated_minutes: Number(e.target.value) })} />
                  </div>
                  <div className="col-6">
                    <label className="form-label small fw-medium">Progress (%)</label>
                    <input type="number" min="0" max="100" className="form-control" value={form.progress_percent} onChange={(e) => setForm({ ...form, progress_percent: Number(e.target.value) })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-sf-subtle" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-sf-primary" disabled={busy}>Save Topic</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Topic?"
        message={`Delete "${deleteTarget?.title}"? Existing study sessions will remain safely preserved.`}
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}

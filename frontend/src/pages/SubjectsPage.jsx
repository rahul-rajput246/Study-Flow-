import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { extractErrorMessage } from '../api/client'
import { ConfirmModal, EmptyState, formatMinutes, LoadingSpinner, StatusBadge } from '../components/UI'
import { useToast } from '../context/ToastContext'

const COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6']
const ICONS = ['bi-book', 'bi-code-slash', 'bi-cpu', 'bi-calculator', 'bi-database', 'bi-globe', 'bi-lightbulb', 'bi-braces']

const EMPTY_FORM = { name: '', description: '', color: '#4f46e5', icon: 'bi-code-slash', status: 'active' }

export default function SubjectsPage() {
  const toast = useToast()
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [showTrash, setShowTrash] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [busy, setBusy] = useState(false)
  const [confirmTarget, setConfirmTarget] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams()
      if (showTrash) params.set('with_trashed', '1')
      if (search.trim()) params.set('search', search.trim())
      const { data } = await api.get(`/subjects?${params.toString()}`)
      setSubjects(data.data || [])
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load subjects.'))
    } finally {
      setLoading(false)
    }
  }, [showTrash, search])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setModalOpen(true)
  }

  const openEdit = (sub) => {
    setEditing(sub)
    setForm({
      name: sub.name,
      description: sub.description || '',
      color: sub.color || '#4f46e5',
      icon: sub.icon || 'bi-book',
      status: sub.status || 'active',
    })
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      if (editing) {
        await api.put(`/subjects/${editing.id}`, form)
        toast.success('Subject updated.')
      } else {
        await api.post('/subjects', form)
        toast.success('Subject created.')
      }
      setModalOpen(false)
      load()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    if (!confirmTarget) return
    setBusy(true)
    try {
      await api.delete(`/subjects/${confirmTarget.id}`)
      toast.info(`"${confirmTarget.name}" moved to trash.`)
      setConfirmTarget(null)
      load()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const handleRestore = async (sub) => {
    try {
      await api.post(`/subjects/${sub.id}/restore`)
      toast.success(`"${sub.name}" restored.`)
      load()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    }
  }

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div>
          <h3 className="fw-bold mb-0">Subjects</h3>
          <p className="small sf-muted mb-0">Organize your courses and monitor topic completion progress.</p>
        </div>
        <button type="button" className="btn btn-sf-primary" onClick={openCreate}>
          <i className="bi bi-plus-lg me-1" /> New Subject
        </button>
      </div>

      <div className="sf-card p-3 mb-4 d-flex flex-wrap gap-2 align-items-center justify-content-between">
        <div className="input-group" style={{ maxWidth: 320 }}>
          <span className="input-group-text bg-transparent border-end-0 sf-muted"><i className="bi bi-search" /></span>
          <input
            type="text"
            className="form-control border-start-0"
            placeholder="Search subjects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="form-check form-switch mb-0">
          <input
            id="showTrashToggle"
            type="checkbox"
            className="form-check-input"
            checked={showTrash}
            onChange={(e) => setShowTrash(e.target.checked)}
          />
          <label className="form-check-label small sf-muted" htmlFor="showTrashToggle">
            Show deleted / restore
          </label>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {loading ? (
        <LoadingSpinner label="Loading subjects..." />
      ) : subjects.length === 0 ? (
        <div className="sf-card">
          <EmptyState
            icon="bi-collection"
            title="No subjects yet"
            description="Create your first subject like JavaScript, Data Structures, or Organic Chemistry."
            action={<button type="button" className="btn btn-sf-primary" onClick={openCreate}>Create First Subject</button>}
          />
        </div>
      ) : (
        <div className="row g-3">
          {subjects.map((sub) => (
            <div key={sub.id} className="col-md-6 col-xl-4">
              <div className={`sf-card p-4 h-100 d-flex flex-column ${sub.deleted_at ? 'opacity-75' : ''}`}>
                <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
                  <div className="d-flex align-items-center gap-3 min-w-0">
                    <div
                      className="sf-stat-icon"
                      style={{ background: `${sub.color}22`, color: sub.color }}
                    >
                      <i className={`bi ${sub.icon || 'bi-book'}`} />
                    </div>
                    <div className="min-w-0">
                      <h5 className="fw-semibold mb-0 text-truncate">{sub.name}</h5>
                      <div className="d-flex gap-1 mt-1">
                        <StatusBadge status={sub.deleted_at ? 'archived' : sub.status} />
                        {sub.deleted_at && <span className="badge text-bg-danger bg-opacity-75">Deleted</span>}
                      </div>
                    </div>
                  </div>
                </div>

                <p className="small sf-muted flex-grow-1 mb-3">
                  {sub.description || 'No description added yet.'}
                </p>

                <div className="mb-3">
                  <div className="d-flex justify-content-between small mb-1">
                    <span className="sf-muted">{sub.completed_topics_count}/{sub.topics_count} topics</span>
                    <span className="fw-semibold">{sub.progress_percent}%</span>
                  </div>
                  <div className="progress" style={{ height: 6 }}>
                    <div
                      className="progress-bar"
                      style={{ width: `${sub.progress_percent}%`, backgroundColor: sub.color }}
                    />
                  </div>
                </div>

                <div className="d-flex align-items-center justify-content-between pt-2 border-top" style={{ borderColor: 'var(--sf-border)' }}>
                  <span className="small sf-muted">
                    <i className="bi bi-clock me-1" />{formatMinutes(sub.total_study_minutes)}
                  </span>
                  <div className="d-flex gap-1">
                    {sub.deleted_at ? (
                      <button type="button" className="btn btn-sm btn-success" onClick={() => handleRestore(sub)}>
                        <i className="bi bi-arrow-counterclockwise me-1" /> Restore
                      </button>
                    ) : (
                      <>
                        <Link to={`/subjects/${sub.id}`} className="btn btn-sm btn-sf-subtle">Open</Link>
                        <button type="button" className="btn btn-sm btn-sf-subtle" onClick={() => openEdit(sub)} title="Edit">
                          <i className="bi bi-pencil" />
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setConfirmTarget(sub)} title="Delete">
                          <i className="bi bi-trash" />
                        </button>
                      </>
                    )}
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
                <h5 className="modal-title fw-semibold">{editing ? 'Edit Subject' : 'Create Subject'}</h5>
                <button type="button" className="btn-close" onClick={() => setModalOpen(false)} />
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label small fw-medium">Subject name</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    maxLength={150}
                    placeholder="e.g., Data Structures & Algorithms"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-medium">Description</label>
                  <textarea
                    rows={3}
                    className="form-control"
                    placeholder="What are your goals for this subject?"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
                <div className="row g-2 mb-3">
                  <div className="col-sm-6">
                    <label className="form-label small fw-medium">Color</label>
                    <div className="d-flex gap-2 flex-wrap">
                      {COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setForm({ ...form, color: c })}
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: '50%',
                            background: c,
                            border: form.color === c ? '3px solid var(--sf-text)' : '2px solid transparent',
                          }}
                          aria-label={`Color ${c}`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-medium">Status</label>
                    <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      <option value="active">Active</option>
                      <option value="completed">Completed</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="form-label small fw-medium">Icon</label>
                  <div className="d-flex gap-2 flex-wrap">
                    {ICONS.map((ic) => (
                      <button
                        key={ic}
                        type="button"
                        className={`btn btn-sm ${form.icon === ic ? 'btn-sf-primary' : 'btn-sf-subtle'}`}
                        onClick={() => setForm({ ...form, icon: ic })}
                      >
                        <i className={`bi ${ic}`} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-sf-subtle" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-sf-primary" disabled={busy}>
                  {busy ? 'Saving...' : editing ? 'Save Changes' : 'Create Subject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmTarget)}
        title="Delete Subject?"
        message={`"${confirmTarget?.name}" and its topics will move to trash. Your historical study hours and streaks remain safely preserved.`}
        confirmLabel="Move to Trash"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  )
}

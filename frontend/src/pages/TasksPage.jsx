import { useCallback, useEffect, useState } from 'react'
import api, { extractErrorMessage } from '../api/client'
import { ConfirmModal, EmptyState, LoadingSpinner, PriorityBadge, StatusBadge } from '../components/UI'
import { useToast } from '../context/ToastContext'

const EMPTY_TASK = { title: '', description: '', subject_id: '', topic_id: '', due_date: '', priority: 'medium' }

export default function TasksPage() {
  const toast = useToast()
  const [tasks, setTasks] = useState([])
  const [subjects, setSubjects] = useState([])
  const [topics, setTopics] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_TASK)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const qs = new URLSearchParams()
      if (statusFilter) qs.set('status', statusFilter)
      if (priorityFilter) qs.set('priority', priorityFilter)
      if (search.trim()) qs.set('search', search.trim())
      const [tRes, sRes, topRes] = await Promise.all([
        api.get(`/tasks?${qs.toString()}`),
        api.get('/subjects'),
        api.get('/topics'),
      ])
      setTasks(tRes.data.data || [])
      setSubjects(sRes.data.data || [])
      setTopics(topRes.data.data || [])
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to load tasks.'))
    } finally {
      setLoading(false)
    }
  }, [statusFilter, priorityFilter, search, toast])

  useEffect(() => {
    load()
  }, [load])

  const filteredTopics = form.subject_id
    ? topics.filter((t) => String(t.subject_id) === String(form.subject_id))
    : topics

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_TASK)
    setModalOpen(true)
  }

  const openEdit = (t) => {
    setEditing(t)
    setForm({
      title: t.title,
      description: t.description || '',
      subject_id: t.subject_id || '',
      topic_id: t.topic_id || '',
      due_date: t.due_date || '',
      priority: t.priority,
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
      due_date: form.due_date || null,
    }
    try {
      if (editing) {
        await api.put(`/tasks/${editing.id}`, payload)
        toast.success('Task updated.')
      } else {
        await api.post('/tasks', payload)
        toast.success('Task added.')
      }
      setModalOpen(false)
      load()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const handleToggle = async (task) => {
    try {
      await api.post(`/tasks/${task.id}/toggle`)
      toast.success(task.status === 'completed' ? 'Task reopened.' : 'Task completed!')
      load()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setBusy(true)
    try {
      await api.delete(`/tasks/${deleteTarget.id}`)
      toast.info('Task deleted.')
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
          <h3 className="fw-bold mb-0">Tasks</h3>
          <p className="small sf-muted mb-0">Manage assignments, due dates, priorities, and overdue follow-ups.</p>
        </div>
        <button type="button" className="btn btn-sf-primary" onClick={openCreate}>
          <i className="bi bi-plus-lg me-1" /> Add Task
        </button>
      </div>

      <div className="sf-card p-3 mb-4 row g-2 align-items-center mx-0">
        <div className="col-md-5">
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="col-6 col-md-3">
          <select className="form-select form-select-sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
            <option value="completed">Completed</option>
          </select>
        </div>
        <div className="col-6 col-md-4">
          <select className="form-select form-select-sm" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="">All priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading tasks..." />
      ) : tasks.length === 0 ? (
        <div className="sf-card">
          <EmptyState
            icon="bi-check2-square"
            title="No tasks found"
            description="Add assignments or reading tasks to stay on top of deadlines."
            action={<button type="button" className="btn btn-sf-primary" onClick={openCreate}>Create First Task</button>}
          />
        </div>
      ) : (
        <div className="sf-card">
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead>
                <tr className="small sf-muted">
                  <th style={{ width: 44 }}>Done</th>
                  <th>Task</th>
                  <th>Subject / Topic</th>
                  <th>Priority</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id} className={t.status === 'completed' ? 'opacity-75' : ''}>
                    <td>
                      <input
                        type="checkbox"
                        className="form-check-input sf-cursor-pointer"
                        checked={t.status === 'completed'}
                        onChange={() => handleToggle(t)}
                      />
                    </td>
                    <td>
                      <div className={`fw-medium ${t.status === 'completed' ? 'text-decoration-line-through' : ''}`}>
                        {t.title}
                      </div>
                      {t.description && <div className="small sf-muted text-truncate" style={{ maxWidth: 280 }}>{t.description}</div>}
                    </td>
                    <td className="small">
                      {t.subject ? (
                        <span className="d-inline-flex align-items-center gap-1">
                          <span className="sf-color-dot" style={{ background: t.subject.color }} />
                          {t.subject.name}
                        </span>
                      ) : <span className="sf-muted">—</span>}
                      {t.topic && <div className="sf-muted" style={{ fontSize: '0.75rem' }}>{t.topic.title}</div>}
                    </td>
                    <td><PriorityBadge priority={t.priority} /></td>
                    <td className={`small ${t.is_overdue ? 'text-danger fw-semibold' : 'sf-muted'}`}>
                      {t.due_date || 'No due date'}
                      {t.is_overdue && <span className="ms-1 badge text-bg-danger">Overdue</span>}
                    </td>
                    <td><StatusBadge status={t.status} /></td>
                    <td className="text-end text-nowrap">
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
        </div>
      )}

      {modalOpen && (
        <div className="modal d-block" tabIndex="-1" style={{ background: 'rgba(0,0,0,0.5)' }} role="dialog" aria-modal="true">
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content" onSubmit={handleSave}>
              <div className="modal-header">
                <h5 className="modal-title fw-semibold">{editing ? 'Edit Task' : 'New Task'}</h5>
                <button type="button" className="btn-close" onClick={() => setModalOpen(false)} />
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label small fw-medium">Title</label>
                  <input type="text" className="form-control" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-medium">Description</label>
                  <textarea rows={2} className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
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
                <div className="row g-2">
                  <div className="col-6">
                    <label className="form-label small fw-medium">Due date</label>
                    <input type="date" className="form-control" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
                  </div>
                  <div className="col-6">
                    <label className="form-label small fw-medium">Priority</label>
                    <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-sf-subtle" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-sf-primary" disabled={busy}>Save Task</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Task?"
        message={`Delete "${deleteTarget?.title}"?`}
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}

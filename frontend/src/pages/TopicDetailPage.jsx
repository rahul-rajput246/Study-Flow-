import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { extractErrorMessage } from '../api/client'
import { formatMinutes, LoadingSpinner, PriorityBadge, StatusBadge } from '../components/UI'
import { useToast } from '../context/ToastContext'

export default function TopicDetailPage() {
  const { id } = useParams()
  const toast = useToast()
  const [topic, setTopic] = useState(null)
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [progress, setProgress] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get(`/topics/${id}`)
      setTopic(data.data)
      setProgress(data.data.progress_percent)
      setSessions(data.meta?.sessions || [])
    } catch (err) {
      setError(extractErrorMessage(err, 'Topic not found.'))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  const updateField = async (patch) => {
    try {
      await api.put(`/topics/${id}`, patch)
      toast.success('Topic progress updated.')
      load()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    }
  }

  if (loading) return <LoadingSpinner />
  if (error || !topic) return <div className="alert alert-danger">{error || 'Topic not found.'}</div>

  return (
    <div>
      <Link to={`/subjects/${topic.subject_id}`} className="small text-decoration-none sf-muted">
        <i className="bi bi-arrow-left me-1" /> Back to {topic.subject?.name || 'Subject'}
      </Link>

      <div className="sf-card p-4 mt-3 mb-4">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
          <div>
            <h3 className="fw-bold mb-1">{topic.title}</h3>
            <div className="d-flex gap-2 align-items-center flex-wrap">
              <StatusBadge status={topic.status} />
              <PriorityBadge priority={topic.priority} />
              <span className="small sf-muted">Est: {formatMinutes(topic.estimated_minutes)} · Actual: {formatMinutes(topic.actual_minutes)}</span>
            </div>
          </div>
          <Link to={`/timer?subject_id=${topic.subject_id}&topic_id=${topic.id}`} className="btn btn-sf-primary btn-sm">
            <i className="bi bi-play-fill me-1" /> Start Timer on Topic
          </Link>
        </div>

        <p className="sf-muted mb-3">{topic.description || 'No description provided.'}</p>

        <div className="row g-3 align-items-center">
          <div className="col-md-6">
            <label className="form-label small fw-medium d-flex justify-content-between">
              <span>Completion Progress</span>
              <strong>{progress}%</strong>
            </label>
            <input
              type="range"
              min="0"
              max="100"
              className="form-range"
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
            />
          </div>
          <div className="col-md-6 d-flex gap-2 flex-wrap">
            <button type="button" className="btn btn-sm btn-sf-primary" onClick={() => updateField({ progress_percent: progress, status: progress >= 100 ? 'completed' : progress > 0 ? 'in_progress' : 'not_started' })}>
              Save Progress
            </button>
            <button type="button" className="btn btn-sm btn-outline-success" onClick={() => updateField({ status: 'completed' })}>
              Mark Completed
            </button>
          </div>
        </div>
      </div>

      <div className="sf-card p-4">
        <h5 className="fw-semibold mb-3">Study Session History ({sessions.length})</h5>
        {sessions.length === 0 ? (
          <p className="small sf-muted mb-0">No recorded sessions on this topic yet.</p>
        ) : (
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead>
                <tr className="small sf-muted">
                  <th>Date</th>
                  <th>Mode</th>
                  <th>Duration</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.id}>
                    <td>{s.study_date}</td>
                    <td className="text-capitalize">{s.mode}</td>
                    <td>{Math.max(1, Math.round(s.actual_seconds / 60))}m</td>
                    <td className="small sf-muted">{s.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

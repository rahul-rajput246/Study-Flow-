import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api, { extractErrorMessage } from '../api/client'
import { EmptyState, formatSeconds, LoadingSpinner, StatusBadge } from '../components/UI'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function TimerPage() {
  const { user } = useAuth()
  const toast = useToast()
  const [params] = useSearchParams()

  const [active, setActive] = useState(null)
  const [history, setHistory] = useState([])
  const [subjects, setSubjects] = useState([])
  const [topics, setTopics] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const [mode, setMode] = useState('pomodoro')
  const [subjectId, setSubjectId] = useState(params.get('subject_id') || '')
  const [topicId, setTopicId] = useState(params.get('topic_id') || '')
  const [scheduleId] = useState(params.get('schedule_id') || '')
  const [plannedMinutes, setPlannedMinutes] = useState(
    Number(params.get('minutes')) || user?.pomodoro_focus_minutes || 25
  )
  const [notes, setNotes] = useState('')
  const [breakLeftSec, setBreakLeftSec] = useState(0)

  const [displaySeconds, setDisplaySeconds] = useState(0)
  const serverOffsetRef = useRef(0)

  const syncFromSession = useCallback((sess) => {
    setActive(sess)
    if (!sess) {
      setDisplaySeconds(0)
      return
    }
    if (sess.server_now) {
      serverOffsetRef.current = Date.parse(sess.server_now) - Date.now()
    }
    setNotes(sess.notes || '')
    setDisplaySeconds(sess.elapsed_seconds ?? 0)
  }, [])

  const loadAll = useCallback(async () => {
    try {
      const [aRes, hRes, sRes, tRes] = await Promise.all([
        api.get('/study-sessions/active'),
        api.get('/study-sessions?per_page=10'),
        api.get('/subjects'),
        api.get('/topics'),
      ])
      syncFromSession(aRes.data.data)
      setHistory(hRes.data.data || [])
      setSubjects(sRes.data.data || [])
      setTopics(tRes.data.data || [])
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load study timer.'))
    } finally {
      setLoading(false)
    }
  }, [syncFromSession, toast])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  // Re-sync accurately on tab focus & cross-tab timer mutations
  useEffect(() => {
    const resync = async () => {
      try {
        const { data } = await api.get('/study-sessions/active')
        syncFromSession(data.data)
      } catch {
        // silent
      }
    }
    const onVis = () => {
      if (document.visibilityState === 'visible') resync()
    }
    const onStorage = (e) => {
      if (e.key === 'sf_timer_sync') resync()
    }
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('storage', onStorage)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('storage', onStorage)
    }
  }, [syncFromSession])

  // UI tick derives elapsed strictly from authoritative server timestamps
  useEffect(() => {
    if (!active || active.status !== 'running') return
    const tick = () => {
      const serverNowMs = Date.now() + serverOffsetRef.current
      const startMs = Date.parse(active.started_at)
      const gross = Math.max(0, Math.floor((serverNowMs - startMs) / 1000))
      const elapsed = Math.max(0, gross - (active.paused_seconds || 0))
      setDisplaySeconds(elapsed)
    }
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [active])

  // Local break countdown helper (non-recorded rest interval after Pomodoro)
  useEffect(() => {
    if (breakLeftSec <= 0) return
    const id = window.setInterval(() => setBreakLeftSec((s) => Math.max(0, s - 1)), 1000)
    return () => window.clearInterval(id)
  }, [breakLeftSec])

  const notifyOtherTabs = () => {
    localStorage.setItem('sf_timer_sync', String(Date.now()))
  }

  const handleStart = async () => {
    setBusy(true)
    setBreakLeftSec(0)
    try {
      const payload = {
        mode,
        subject_id: subjectId ? Number(subjectId) : null,
        topic_id: topicId ? Number(topicId) : null,
        schedule_id: scheduleId ? Number(scheduleId) : null,
        planned_minutes: mode === 'stopwatch' ? null : Number(plannedMinutes),
        notes: notes || null,
      }
      const { data } = await api.post('/study-sessions', payload)
      syncFromSession(data.data)
      notifyOtherTabs()
      toast.success('Focus session started!')
    } catch (err) {
      if (err?.response?.status === 409 && err.response.data?.data) {
        syncFromSession(err.response.data.data)
        toast.info('Resumed your existing active session.')
      } else {
        toast.error(extractErrorMessage(err))
      }
    } finally {
      setBusy(false)
    }
  }

  const handlePause = async () => {
    if (!active) return
    setBusy(true)
    try {
      const { data } = await api.post(`/study-sessions/${active.id}/pause`)
      syncFromSession(data.data)
      notifyOtherTabs()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const handleResume = async () => {
    if (!active) return
    setBusy(true)
    try {
      const { data } = await api.post(`/study-sessions/${active.id}/resume`)
      syncFromSession(data.data)
      notifyOtherTabs()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const handleStop = async (abandon = false) => {
    if (!active) return
    setBusy(true)
    try {
      await api.post(`/study-sessions/${active.id}/stop`, { notes, abandon })
      syncFromSession(null)
      notifyOtherTabs()
      if (!abandon) {
        toast.success('Session saved to your study history!')
        if (active.mode === 'pomodoro') {
          setBreakLeftSec((user?.pomodoro_short_break_minutes || 5) * 60)
        }
      } else {
        toast.info('Session discarded.')
      }
      loadAll()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const filteredTopics = useMemo(
    () => (subjectId ? topics.filter((t) => String(t.subject_id) === String(subjectId)) : topics),
    [subjectId, topics]
  )

  const timerDisplay = useMemo(() => {
    if (breakLeftSec > 0 && !active) {
      return { text: formatSeconds(breakLeftSec), label: 'Break Time', pct: 100 }
    }
    const targetSec = active?.planned_seconds ?? (mode === 'stopwatch' ? 0 : plannedMinutes * 60)
    if (active) {
      if (active.mode !== 'stopwatch' && targetSec > 0) {
        const rem = Math.max(0, targetSec - displaySeconds)
        const pct = Math.min(100, Math.round((displaySeconds / targetSec) * 100))
        return {
          text: formatSeconds(rem),
          label: rem === 0 ? 'Goal Reached! Stop to Save' : active.status === 'paused' ? 'Paused' : 'Remaining',
          pct,
        }
      }
      return {
        text: formatSeconds(displaySeconds),
        label: active.status === 'paused' ? 'Paused' : 'Elapsed Focus',
        pct: Math.min(100, Math.round(((displaySeconds % 3600) / 3600) * 100)),
      }
    }
    return {
      text: formatSeconds(mode === 'stopwatch' ? 0 : plannedMinutes * 60),
      label: mode === 'stopwatch' ? 'Ready (Stopwatch)' : `Ready (${plannedMinutes}m)`,
      pct: 0,
    }
  }, [active, breakLeftSec, displaySeconds, mode, plannedMinutes])

  if (loading) return <LoadingSpinner label="Syncing timer state..." />

  return (
    <div className="row g-4 align-items-stretch">
      <div className="col-lg-7">
        <div className="sf-card p-4 p-md-5 text-center h-100">
          <div className="sf-segmented mb-4">
            {['pomodoro', 'countdown', 'stopwatch'].map((m) => (
              <button
                key={m}
                type="button"
                disabled={Boolean(active)}
                className={`sf-seg-btn text-capitalize ${(active?.mode || mode) === m ? 'active' : ''}`}
                onClick={() => {
                  setMode(m)
                  if (m === 'pomodoro') setPlannedMinutes(user?.pomodoro_focus_minutes || 25)
                }}
              >
                {m}
              </button>
            ))}
          </div>

          <div
            className={`sf-timer-ring mb-4 ${active?.status === 'running' ? 'is-running' : ''}`}
            style={{ '--progress': `${timerDisplay.pct}%` }}
          >
            <div className="sf-timer-inner">
              <div className="sf-timer-display">{timerDisplay.text}</div>
              <div className="small sf-muted mt-1">{timerDisplay.label}</div>
            </div>
          </div>

          {!active ? (
            <div className="text-start mx-auto" style={{ maxWidth: 440 }}>
              <div className="row g-2 mb-3">
                <div className="col-sm-6">
                  <label className="form-label small fw-medium">Subject</label>
                  <select className="form-select" value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setTopicId('') }}>
                    <option value="">General study</option>
                    {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div className="col-sm-6">
                  <label className="form-label small fw-medium">Topic (optional)</label>
                  <select className="form-select" value={topicId} onChange={(e) => setTopicId(e.target.value)}>
                    <option value="">None</option>
                    {filteredTopics.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
                  </select>
                </div>
              </div>

              {mode !== 'stopwatch' && (
                <div className="mb-3">
                  <label className="form-label small fw-medium">Focus duration (minutes)</label>
                  <input
                    type="number"
                    min="1"
                    max="360"
                    className="form-control"
                    value={plannedMinutes}
                    onChange={(e) => setPlannedMinutes(Number(e.target.value))}
                  />
                  {mode === 'pomodoro' && (
                    <div className="row g-2 mt-1">
                      <div className="col-6">
                        <button type="button" className="btn btn-sm btn-sf-subtle w-100" onClick={() => setBreakLeftSec((user?.pomodoro_short_break_minutes || 5) * 60)}>
                          Short Break ({user?.pomodoro_short_break_minutes || 5}m)
                        </button>
                      </div>
                      <div className="col-6">
                        <button type="button" className="btn btn-sm btn-sf-subtle w-100" onClick={() => setBreakLeftSec((user?.pomodoro_long_break_minutes || 15) * 60)}>
                          Long Break ({user?.pomodoro_long_break_minutes || 15}m)
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <button type="button" className="btn btn-sf-primary btn-lg w-100" onClick={handleStart} disabled={busy}>
                <i className="bi bi-play-fill me-1" /> Start Focus Session
              </button>
            </div>
          ) : (
            <div className="mx-auto" style={{ maxWidth: 440 }}>
              <div className="mb-3 d-flex justify-content-center gap-2 align-items-center flex-wrap">
                <StatusBadge status={active.status} />
                {active.subject && <span className="badge text-bg-light text-dark">{active.subject.name}</span>}
                {active.topic && <span className="small sf-muted">{active.topic.title}</span>}
              </div>

              <div className="mb-3 text-start">
                <label className="form-label small fw-medium">Session notes</label>
                <textarea
                  rows={2}
                  className="form-control"
                  placeholder="Key takeaways or blockers..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <div className="d-flex gap-2 justify-content-center flex-wrap">
                {active.status === 'running' ? (
                  <button type="button" className="btn btn-warning px-4" onClick={handlePause} disabled={busy}>
                    <i className="bi bi-pause-fill me-1" /> Pause
                  </button>
                ) : (
                  <button type="button" className="btn btn-success px-4" onClick={handleResume} disabled={busy}>
                    <i className="bi bi-play-fill me-1" /> Resume
                  </button>
                )}
                <button type="button" className="btn btn-sf-primary px-4" onClick={() => handleStop(false)} disabled={busy}>
                  <i className="bi bi-stop-fill me-1" /> Complete &amp; Save
                </button>
                <button type="button" className="btn btn-outline-danger" onClick={() => handleStop(true)} disabled={busy}>
                  Discard
                </button>
              </div>
              <div className="small sf-muted mt-3">
                <i className="bi bi-shield-check me-1 text-success" />
                Timestamps are persisted on the server — safe to refresh or switch tabs.
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="col-lg-5">
        <div className="sf-card p-3 p-md-4 h-100 d-flex flex-column">
          <h5 className="fw-bold mb-3">Recent Sessions</h5>
          {history.length === 0 ? (
            <div className="my-auto">
              <EmptyState
                icon="bi-clock-history"
                title="No sessions recorded yet"
                description="Start a Pomodoro, countdown, or stopwatch session to build your study log and streak."
              />
            </div>
          ) : (
            <ul className="list-group list-group-flush">
              {history.map((s) => (
                <li
                  key={s.id}
                  className="list-group-item bg-transparent px-2 d-flex justify-content-between align-items-center"
                  style={{ borderColor: 'var(--sf-border)', color: 'var(--sf-text)' }}
                >
                  <div className="min-w-0">
                    <div className="small fw-semibold text-truncate d-flex align-items-center gap-2">
                      <span className="sf-color-dot" style={{ background: s.subject?.color || '#64748b' }} />
                      {s.subject?.name || 'General Study'}
                    </div>
                    <div className="sf-muted" style={{ fontSize: '0.75rem' }}>
                      {s.study_date} · {s.mode} {s.topic ? `· ${s.topic.title}` : ''}
                    </div>
                  </div>
                  <div className="text-end">
                    <StatusBadge status={s.status} />
                    <div className="small fw-semibold mt-1">{formatSeconds(s.actual_seconds || s.elapsed_seconds)}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

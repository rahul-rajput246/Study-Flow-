import { useCallback, useEffect, useMemo, useState } from 'react'
import api, { extractErrorMessage } from '../api/client'
import { EmptyState, formatMinutes, LoadingSpinner, StatusBadge, toLocalDateStr } from '../components/UI'
import { useToast } from '../context/ToastContext'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function CalendarPage() {
  const toast = useToast()
  const todayIso = toLocalDateStr(new Date())
  const [cursor, setCursor] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const [data, setData] = useState({ schedules: [], sessions: [], tasks: [], goal_history: [] })
  const [selectedDate, setSelectedDate] = useState(todayIso)
  const [loading, setLoading] = useState(true)

  const year = cursor.getFullYear()
  const month = cursor.getMonth()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const from = toLocalDateStr(new Date(year, month, 1))
      const to = toLocalDateStr(new Date(year, month + 1, 0))
      const res = await api.get(`/calendar?from=${from}&to=${to}`)
      setData(res.data.data)
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load calendar.'))
    } finally {
      setLoading(false)
    }
  }, [year, month, toast])

  useEffect(() => {
    load()
  }, [load])

  const cells = useMemo(() => {
    const start = new Date(year, month, 1)
    const firstWeekday = (start.getDay() + 6) % 7 // Mon=0..Sun=6
    const startCell = new Date(year, month, 1 - firstWeekday)
    const arr = []
    for (let i = 0; i < 42; i++) {
      const dt = new Date(startCell.getFullYear(), startCell.getMonth(), startCell.getDate() + i)
      arr.push({
        iso: toLocalDateStr(dt),
        day: dt.getDate(),
        inMonth: dt.getMonth() === month,
      })
    }
    return arr
  }, [year, month])

  const daySchedules = data.schedules.filter((s) => s.scheduled_date === selectedDate)
  const daySessions = data.sessions.filter((s) => s.study_date === selectedDate)
  const dayTasks = data.tasks.filter((t) => t.due_date === selectedDate)
  const dayGoal = data.goal_history.find((g) => g.date === selectedDate)

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div>
          <h3 className="fw-bold mb-0">Calendar &amp; Activity History</h3>
          <p className="small sf-muted mb-0">Inspect schedules, completed sessions, task deadlines, and daily goals by date.</p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <button type="button" className="btn btn-sm btn-sf-subtle" onClick={() => { setCursor(new Date(new Date().getFullYear(), new Date().getMonth(), 1)); setSelectedDate(todayIso) }}>
            Today
          </button>
          <button type="button" className="btn btn-sm btn-sf-subtle" onClick={() => setCursor(new Date(year, month - 1, 1))} aria-label="Previous month">
            <i className="bi bi-chevron-left" />
          </button>
          <strong style={{ minWidth: 145, textAlign: 'center' }}>
            {cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
          </strong>
          <button type="button" className="btn btn-sm btn-sf-subtle" onClick={() => setCursor(new Date(year, month + 1, 1))} aria-label="Next month">
            <i className="bi bi-chevron-right" />
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="row g-4">
          <div className="col-xl-8">
            <div className="sf-card p-3 p-md-4">
              <div className="sf-cal-grid mb-2">
                {WEEKDAYS.map((w) => (
                  <div key={w} className="small fw-bold text-center sf-muted text-uppercase" style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>{w}</div>
                ))}
              </div>
              <div className="sf-cal-grid">
                {cells.map((c) => {
                  const schCnt = data.schedules.filter((s) => s.scheduled_date === c.iso).length
                  const sesMins = Math.round(
                    data.sessions.filter((s) => s.study_date === c.iso).reduce((acc, s) => acc + s.actual_seconds, 0) / 60
                  )
                  const taskCnt = data.tasks.filter((t) => t.due_date === c.iso).length
                  const isToday = c.iso === todayIso
                  const isSel = c.iso === selectedDate
                  return (
                    <button
                      key={c.iso}
                      type="button"
                      onClick={() => setSelectedDate(c.iso)}
                      className={`sf-cal-cell ${c.inMonth ? '' : 'muted'} ${isSel ? 'selected' : ''} ${isToday ? 'today' : ''}`}
                    >
                      <span className={`sf-cal-day ${isToday ? 'is-today' : ''}`}>{c.day}</span>
                      {sesMins > 0 && <span className="badge text-bg-success bg-opacity-75" style={{ fontSize: '0.62rem' }}>{formatMinutes(sesMins)}</span>}
                      {schCnt > 0 && <span className="badge text-bg-primary bg-opacity-75" style={{ fontSize: '0.62rem' }}>{schCnt} plan</span>}
                      {taskCnt > 0 && <span className="badge text-bg-warning bg-opacity-75" style={{ fontSize: '0.62rem' }}>{taskCnt} task</span>}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="col-xl-4">
            <div className="sf-card p-4 h-100">
              <div className="d-flex justify-content-between align-items-start mb-3">
                <div>
                  <h5 className="fw-bold mb-0 sf-mono">{selectedDate}</h5>
                  {selectedDate === todayIso && (
                    <span className="badge rounded-pill mt-1" style={{ background: 'var(--sf-primary-soft)', color: 'var(--sf-primary)', fontSize: '0.68rem' }}>Today</span>
                  )}
                </div>
                {dayGoal && (
                  <span className="badge text-bg-secondary bg-opacity-25 sf-mono" style={{ color: 'var(--sf-text)' }}>
                    {formatMinutes(dayGoal.minutes_done)} / {formatMinutes(dayGoal.minutes_target)}
                  </span>
                )}
              </div>

              {daySessions.length === 0 && daySchedules.length === 0 && dayTasks.length === 0 ? (
                <EmptyState
                  icon="bi-calendar2-day"
                  title="Nothing logged yet"
                  description="Study sessions, scheduled blocks, and task deadlines for this date appear here."
                />
              ) : (
                <>
                  <h6 className="small fw-bold text-uppercase sf-muted mt-2 mb-2">Study Sessions ({daySessions.length})</h6>
                  {daySessions.length === 0 ? (
                    <p className="small sf-muted">No completed sessions.</p>
                  ) : daySessions.map((s) => (
                    <div key={s.id} className="p-2 px-3 rounded-3 mb-2 d-flex justify-content-between small" style={{ background: 'var(--sf-surface-subtle)' }}>
                      <span className="fw-medium">{s.subject?.name || 'General'}</span>
                      <strong className="sf-mono">{formatMinutes(s.actual_seconds / 60)}</strong>
                    </div>
                  ))}

                  <h6 className="small fw-bold text-uppercase sf-muted mt-3 mb-2">Schedules ({daySchedules.length})</h6>
                  {daySchedules.length === 0 ? (
                    <p className="small sf-muted">No scheduled blocks.</p>
                  ) : daySchedules.map((sch) => (
                    <div key={sch.id} className="p-2 px-3 rounded-3 mb-2 d-flex justify-content-between align-items-center small" style={{ background: 'var(--sf-surface-subtle)' }}>
                      <span>{sch.title} ({sch.planned_minutes}m)</span>
                      <StatusBadge status={sch.status} />
                    </div>
                  ))}

                  <h6 className="small fw-bold text-uppercase sf-muted mt-3 mb-2">Tasks Due ({dayTasks.length})</h6>
                  {dayTasks.length === 0 ? (
                    <p className="small sf-muted mb-0">No task deadlines.</p>
                  ) : dayTasks.map((t) => (
                    <div key={t.id} className="p-2 px-3 rounded-3 mb-2 d-flex justify-content-between align-items-center small" style={{ background: 'var(--sf-surface-subtle)' }}>
                      <span>{t.title}</span>
                      <StatusBadge status={t.status} />
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

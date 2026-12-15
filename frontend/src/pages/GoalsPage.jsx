import { useCallback, useEffect, useState } from 'react'
import api, { extractErrorMessage } from '../api/client'
import { formatMinutes, LoadingSpinner, StatCard } from '../components/UI'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function GoalsPage() {
  const toast = useToast()
  const { refreshUser } = useAuth()
  const [snapshot, setSnapshot] = useState(null)
  const [history, setHistory] = useState({ versions: [], daily: [] })
  const [consistency, setConsistency] = useState(null)
  const [form, setForm] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [gRes, cRes] = await Promise.all([api.get('/goals'), api.get('/consistency?days=91')])
      setSnapshot(gRes.data.data)
      setHistory(gRes.data.meta?.history || { versions: [], daily: [] })
      setForm(gRes.data.data.goal)
      setConsistency(cRes.data.data)
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load goals.'))
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    load()
  }, [load])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const { data } = await api.put('/goals', {
        daily_minutes_target: Number(form.daily_minutes_target),
        weekly_minutes_target: Number(form.weekly_minutes_target),
        daily_sessions_target: Number(form.daily_sessions_target),
        daily_topics_target: Number(form.daily_topics_target),
        daily_tasks_target: Number(form.daily_tasks_target),
        qualifying_day_minutes: Number(form.qualifying_day_minutes),
      })
      setSnapshot(data.data)
      setHistory(data.meta?.history || { versions: [], daily: [] })
      await refreshUser()
      toast.success('Goals saved! Past history stays preserved.')
      load()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (loading || !snapshot || !consistency || !form) return <LoadingSpinner label="Loading goals & streaks..." />

  const p = snapshot.progress
  const g = snapshot.goal

  return (
    <div>
      <div className="mb-4">
        <h3 className="fw-bold mb-0">Goals &amp; Consistency</h3>
        <p className="small sf-muted mb-0">Build steady daily habits. Historical goal targets remain intact when you adjust targets.</p>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-xl-3">
          <StatCard icon="bi-fire" iconBg="rgba(245,158,11,0.14)" iconColor="#f59e0b" label="Current Streak" value={`${consistency.current_streak} days`} subtitle={`Longest: ${consistency.longest_streak} days`} />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard icon="bi-calendar-check" iconBg="rgba(16,185,129,0.14)" iconColor="#10b981" label="Active Days" value={consistency.total_active_days} subtitle={`${consistency.missed_days_last_30} missed in 30d`} />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard icon="bi-speedometer2" iconBg="rgba(79,70,229,0.14)" iconColor="#4f46e5" label="Consistency Score" value={`${consistency.consistency_score}%`} subtitle={`Week: ${consistency.weekly_consistency_percent}% · Month: ${consistency.monthly_consistency_percent}%`} />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard icon="bi-graph-up" iconBg="rgba(14,165,233,0.14)" iconColor="#0ea5e9" label="Weekly Change" value={`${consistency.weekly_improvement_days >= 0 ? '+' : ''}${consistency.weekly_improvement_days} days`} subtitle={`vs last week (${consistency.previous_week_active_days}d)`} />
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-6">
          <div className="sf-card p-4 h-100">
            <h5 className="fw-semibold mb-3">Today&apos;s Goal Progress</h5>
            {[
              { label: 'Daily Study Time', done: formatMinutes(p.daily_minutes_done), target: formatMinutes(g.daily_minutes_target), pct: p.daily_minutes_percent, color: '#4f46e5' },
              { label: 'Weekly Study Time', done: formatMinutes(p.weekly_minutes_done), target: formatMinutes(g.weekly_minutes_target), pct: p.weekly_minutes_percent, color: '#0ea5e9' },
              { label: 'Focus Sessions', done: p.sessions_done, target: g.daily_sessions_target, pct: p.sessions_percent, color: '#10b981' },
              { label: 'Topics Completed', done: p.topics_done, target: g.daily_topics_target, pct: p.topics_percent, color: '#f59e0b' },
              { label: 'Tasks Completed', done: p.tasks_done, target: g.daily_tasks_target, pct: p.tasks_percent, color: '#8b5cf6' },
            ].map((row) => (
              <div key={row.label} className="mb-3">
                <div className="d-flex justify-content-between small mb-1">
                  <span className="fw-medium">{row.label}</span>
                  <span className="sf-muted">{row.done} / {row.target} ({row.pct}%)</span>
                </div>
                <div className="progress" style={{ height: 8 }}>
                  <div className="progress-bar" style={{ width: `${row.pct}%`, background: row.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="col-lg-6">
          <form className="sf-card p-4 h-100" onSubmit={handleSave}>
            <h5 className="fw-semibold mb-1">Configure Goals (Effective Today)</h5>
            <p className="small sf-muted mb-3">Changes create/update today&apos;s effective goal row — past days keep their original target.</p>
            <div className="row g-3">
              <div className="col-6">
                <label className="form-label small fw-medium">Daily study (min)</label>
                <input type="number" min="10" max="720" className="form-control" value={form.daily_minutes_target} onChange={(e) => setForm({ ...form, daily_minutes_target: e.target.value })} />
              </div>
              <div className="col-6">
                <label className="form-label small fw-medium">Weekly study (min)</label>
                <input type="number" min="30" max="5040" className="form-control" value={form.weekly_minutes_target} onChange={(e) => setForm({ ...form, weekly_minutes_target: e.target.value })} />
              </div>
              <div className="col-4">
                <label className="form-label small fw-medium">Sessions / day</label>
                <input type="number" min="1" max="20" className="form-control" value={form.daily_sessions_target} onChange={(e) => setForm({ ...form, daily_sessions_target: e.target.value })} />
              </div>
              <div className="col-4">
                <label className="form-label small fw-medium">Topics / day</label>
                <input type="number" min="0" max="20" className="form-control" value={form.daily_topics_target} onChange={(e) => setForm({ ...form, daily_topics_target: e.target.value })} />
              </div>
              <div className="col-4">
                <label className="form-label small fw-medium">Tasks / day</label>
                <input type="number" min="0" max="30" className="form-control" value={form.daily_tasks_target} onChange={(e) => setForm({ ...form, daily_tasks_target: e.target.value })} />
              </div>
              <div className="col-12">
                <label className="form-label small fw-medium">Minimum minutes for a qualifying streak day</label>
                <input type="number" min="5" max="240" className="form-control" value={form.qualifying_day_minutes} onChange={(e) => setForm({ ...form, qualifying_day_minutes: e.target.value })} />
              </div>
            </div>
            <button type="submit" className="btn btn-sf-primary mt-3" disabled={saving}>
              {saving ? 'Saving...' : 'Save Goal Targets'}
            </button>
          </form>
        </div>
      </div>

      <div className="sf-card p-4 mb-4">
        <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
          <h5 className="fw-semibold mb-0">91-Day Activity Heatmap</h5>
          <span className="small sf-muted">Qualifying threshold: {consistency.qualifying_day_minutes}m / day</span>
        </div>
        <div className="sf-heatmap">
          {consistency.heatmap.map((cell) => (
            <div
              key={cell.date}
              className={`sf-heat-cell lv-${cell.level}`}
              title={`${cell.date}: ${cell.minutes}m ${cell.qualified ? '(Qualified)' : ''}`}
            />
          ))}
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="sf-card p-4 h-100">
            <h5 className="fw-semibold mb-3">Why Consistency Beats Cramming</h5>
            <div className="p-3 rounded mb-2" style={{ background: 'rgba(16,185,129,0.1)' }}>
              <strong className="text-success">Consistent Learner</strong>
              <div className="small sf-muted">6 days × 45m = <strong>270m / week</strong> · Stronger retention &amp; low fatigue</div>
            </div>
            <div className="p-3 rounded mb-3" style={{ background: 'rgba(239,68,68,0.08)' }}>
              <strong className="text-danger">Inconsistent Cramming</strong>
              <div className="small sf-muted">2 days × 135m = <strong>270m / week</strong> · Higher burnout &amp; faster forgetting</div>
            </div>
            <div className="small">
              Your last 7 days: <strong>{formatMinutes(consistency.habit_comparison.your_last_7_days_minutes)}</strong> across <strong>{consistency.weekly_active_days}</strong> qualifying day(s).
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="sf-card p-4 h-100">
            <h5 className="fw-semibold mb-3">Goal Target History</h5>
            {history.versions.length === 0 ? (
              <p className="small sf-muted mb-0">Using default targets until you save your first custom goal.</p>
            ) : (
              <div className="table-responsive">
                <table className="table table-sm align-middle mb-0">
                  <thead>
                    <tr className="small sf-muted">
                      <th>Effective From</th>
                      <th>Daily</th>
                      <th>Weekly</th>
                      <th>Streak Min</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.versions.map((v) => (
                      <tr key={v.id} className="small">
                        <td>{v.effective_from}</td>
                        <td>{formatMinutes(v.daily_minutes_target)}</td>
                        <td>{formatMinutes(v.weekly_minutes_target)}</td>
                        <td>{v.qualifying_day_minutes}m</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

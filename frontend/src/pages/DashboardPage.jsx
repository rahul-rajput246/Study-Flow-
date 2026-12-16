import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js'
import { Bar, Doughnut } from 'react-chartjs-2'
import api, { extractErrorMessage } from '../api/client'
import { formatMinutes, LoadingSpinner, StatCard, StatusBadge } from '../components/UI'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend)

export default function DashboardPage() {
  const { user } = useAuth()
  const toast = useToast()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sendingVerify, setSendingVerify] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await api.get('/dashboard')
      setData(res.data.data)
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const resendVerify = async () => {
    setSendingVerify(true)
    try {
      await api.post('/auth/email/verification-notification')
      toast.info('Verification link sent (check storage/logs/laravel.log in local dev).')
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setSendingVerify(false)
    }
  }

  if (loading) return <LoadingSpinner label="Loading your StudyFlow dashboard..." />
  if (error || !data) return <div className="alert alert-danger">{error || 'Dashboard unavailable.'}</div>

  const gp = data.goals.progress
  const goal = data.goals.goal

  const weeklyChart = {
    labels: data.weekly_series.map((w) => w.label),
    datasets: [
      {
        label: 'Hours Studied',
        data: data.weekly_series.map((w) => w.hours),
        backgroundColor: '#4f46e5',
        borderRadius: 6,
      },
    ],
  }

  const subjectChart = {
    labels: data.subject_distribution.length ? data.subject_distribution.map((s) => s.name) : ['No data yet'],
    datasets: [
      {
        data: data.subject_distribution.length ? data.subject_distribution.map((s) => s.minutes) : [1],
        backgroundColor: data.subject_distribution.length
          ? data.subject_distribution.map((s) => s.color)
          : ['#cbd5e1'],
        borderWidth: 0,
      },
    ],
  }

  return (
    <div>
      {!user?.email_verified_at && (
        <div className="alert alert-warning d-flex flex-wrap align-items-center justify-content-between gap-2 py-2 small mb-3">
          <span><i className="bi bi-envelope-exclamation me-2" />Please verify your email address ({user?.email}).</span>
          <button type="button" className="btn btn-sm btn-warning" onClick={resendVerify} disabled={sendingVerify}>
            {sendingVerify ? 'Sending...' : 'Resend Link'}
          </button>
        </div>
      )}

      <div className="sf-welcome-banner mb-4">
        <div className="row align-items-center g-3 position-relative" style={{ zIndex: 1 }}>
          <div className="col-lg-7">
            <div className="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill mb-2 small fw-semibold" style={{ background: 'rgba(255,255,255,0.16)' }}>
              <i className="bi bi-fire" /> {data.consistency.current_streak}-day streak · {data.today}
            </div>
            <h2 className="fw-bold mb-1">Welcome back, {user?.name?.split(' ')[0]} 👋</h2>
            <p className="mb-3" style={{ opacity: 0.9 }}>
              You&apos;ve studied <strong>{formatMinutes(gp.daily_minutes_done)}</strong> of your <strong>{formatMinutes(goal.daily_minutes_target)}</strong> daily goal ({gp.daily_minutes_percent}%).
            </p>
            <div className="progress" style={{ height: 8, maxWidth: 360, background: 'rgba(255,255,255,0.22)' }}>
              <div className="progress-bar bg-white" style={{ width: `${gp.daily_minutes_percent}%` }} />
            </div>
          </div>
          <div className="col-lg-5 d-flex flex-wrap gap-2 justify-content-lg-end">
            <Link to="/timer" className="btn btn-light fw-semibold" style={{ color: '#4338ca' }}>
              <i className="bi bi-play-fill me-1" /> Start Timer
            </Link>
            <Link to="/planner" className="btn text-white border border-white border-opacity-50" style={{ background: 'rgba(255,255,255,0.12)' }}>
              <i className="bi bi-calendar-plus me-1" /> Plan Block
            </Link>
            <Link to="/tasks" className="btn text-white border border-white border-opacity-50" style={{ background: 'rgba(255,255,255,0.12)' }}>
              <i className="bi bi-plus-lg me-1" /> Add Task
            </Link>
          </div>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-xl-3">
          <StatCard
            icon="bi-clock-fill"
            iconBg="rgba(79,70,229,0.14)"
            iconColor="#4f46e5"
            label="Today's Study"
            value={formatMinutes(gp.daily_minutes_done)}
            subtitle={`Goal: ${formatMinutes(goal.daily_minutes_target)} (${gp.daily_minutes_percent}%)`}
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            icon="bi-fire"
            iconBg="rgba(245,158,11,0.14)"
            iconColor="#f59e0b"
            label="Current Streak"
            value={`${data.consistency.current_streak} days`}
            subtitle={`Longest: ${data.consistency.longest_streak} days`}
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            icon="bi-calendar-range"
            iconBg="rgba(14,165,233,0.14)"
            iconColor="#0ea5e9"
            label="Weekly / Monthly"
            value={`${data.totals.week_hours}h`}
            subtitle={`This month: ${data.totals.month_hours}h`}
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            icon="bi-check2-circle"
            iconBg="rgba(16,185,129,0.14)"
            iconColor="#10b981"
            label="Topics / Tasks"
            value={`${data.topics_summary.completed}/${data.topics_summary.total}`}
            subtitle={`${data.tasks_summary.pending} pending tasks (${data.tasks_summary.overdue} overdue)`}
          />
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-8">
          <div className="sf-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-semibold mb-0">Weekly Study Hours</h5>
              <Link to="/analytics" className="small text-decoration-none">Full Analytics</Link>
            </div>
            <div style={{ height: 260 }}>
              <Bar
                data={weeklyChart}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: { y: { beginAtZero: true } },
                }}
              />
            </div>
          </div>
        </div>
        <div className="col-lg-4">
          <div className="sf-card p-4 h-100 d-flex flex-column">
            <h5 className="fw-semibold mb-3">Subject Distribution</h5>
            <div style={{ height: 220 }} className="position-relative">
              <Doughnut
                data={subjectChart}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: 'bottom' } },
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-4">
          <div className="sf-card p-3 h-100">
            <div className="d-flex justify-content-between align-items-center px-2 pt-2 mb-2">
              <h6 className="fw-semibold mb-0">Active Subjects ({data.active_subjects_count})</h6>
              <Link to="/subjects" className="small text-decoration-none">View all</Link>
            </div>
            {data.subjects_progress.length === 0 ? (
              <p className="small sf-muted px-2">No subjects yet. Create your first subject to track progress.</p>
            ) : (
              <div className="px-2">
                {data.subjects_progress.map((s) => (
                  <Link key={s.id} to={`/subjects/${s.id}`} className="d-block text-decoration-none mb-3" style={{ color: 'var(--sf-text)' }}>
                    <div className="d-flex justify-content-between small mb-1">
                      <span className="fw-medium">{s.name}</span>
                      <span className="sf-muted">{s.progress_percent}%</span>
                    </div>
                    <div className="progress" style={{ height: 6 }}>
                      <div className="progress-bar" style={{ width: `${s.progress_percent}%`, background: s.color }} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-4">
          <div className="sf-card p-3 h-100">
            <div className="d-flex justify-content-between align-items-center px-2 pt-2 mb-2">
              <h6 className="fw-semibold mb-0">Today&apos;s Schedule</h6>
              <Link to="/planner" className="small text-decoration-none">Planner</Link>
            </div>
            {data.today_schedules.length === 0 ? (
              <p className="small sf-muted px-2">Nothing scheduled today. Upcoming blocks: {data.upcoming_schedules.length}.</p>
            ) : (
              <ul className="list-group list-group-flush">
                {data.today_schedules.map((sch) => (
                  <li key={sch.id} className="list-group-item bg-transparent px-2 d-flex justify-content-between align-items-center" style={{ borderColor: 'var(--sf-border)', color: 'var(--sf-text)' }}>
                    <div className="min-w-0">
                      <div className="small fw-medium text-truncate">{sch.title}</div>
                      <div className="sf-muted" style={{ fontSize: '0.75rem' }}>{sch.planned_minutes}m</div>
                    </div>
                    <StatusBadge status={sch.status} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="col-lg-4">
          <div className="sf-card p-3 h-100">
            <div className="d-flex justify-content-between align-items-center px-2 pt-2 mb-2">
              <h6 className="fw-semibold mb-0">Pending Tasks</h6>
              <Link to="/tasks" className="small text-decoration-none">Tasks</Link>
            </div>
            {data.pending_tasks.length === 0 ? (
              <p className="small sf-muted px-2">All caught up! No pending tasks right now.</p>
            ) : (
              <ul className="list-group list-group-flush">
                {data.pending_tasks.map((t) => (
                  <li key={t.id} className="list-group-item bg-transparent px-2 d-flex justify-content-between align-items-center" style={{ borderColor: 'var(--sf-border)', color: 'var(--sf-text)' }}>
                    <div className="min-w-0">
                      <div className="small fw-medium text-truncate">{t.title}</div>
                      <div className={t.is_overdue ? 'text-danger' : 'sf-muted'} style={{ fontSize: '0.75rem' }}>
                        {t.due_date || 'No due date'} {t.is_overdue ? '· Overdue' : ''}
                      </div>
                    </div>
                    <span className="badge text-bg-warning bg-opacity-75 text-capitalize">{t.priority}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

import { useCallback, useEffect, useState } from 'react'
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js'
import { Bar, Doughnut, Line } from 'react-chartjs-2'
import api, { extractErrorMessage } from '../api/client'
import { formatMinutes, LoadingSpinner, StatCard } from '../components/UI'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Filler, Tooltip, Legend)

export default function AnalyticsPage() {
  const [days, setDays] = useState(30)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await api.get(`/analytics?days=${days}`)
      setData(res.data.data)
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load analytics.'))
    } finally {
      setLoading(false)
    }
  }, [days])

  useEffect(() => {
    load()
  }, [load])

  if (loading) return <LoadingSpinner label="Calculating study analytics..." />
  if (error || !data) return <div className="alert alert-danger">{error}</div>

  const t = data.totals

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div>
          <h3 className="fw-bold mb-0">Analytics &amp; Reports</h3>
          <p className="small sf-muted mb-0">Real metrics calculated exclusively from your recorded sessions and schedules.</p>
        </div>
        <div className="btn-group btn-group-sm">
          {[14, 30, 90, 365].map((d) => (
            <button key={d} type="button" className={`btn ${days === d ? 'btn-sf-primary' : 'btn-sf-subtle'}`} onClick={() => setDays(d)}>
              {d === 365 ? '1Y' : `${d}D`}
            </button>
          ))}
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-xl-3">
          <StatCard icon="bi-hourglass-split" label="Total Study Hours" value={`${t.total_hours}h`} subtitle={`${t.total_sessions} completed sessions`} />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard icon="bi-calendar-week" iconBg="rgba(14,165,233,0.14)" iconColor="#0ea5e9" label="Daily / Weekly Avg" value={formatMinutes(t.daily_average_minutes)} subtitle={`${t.weekly_average_hours}h per week`} />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard icon="bi-bullseye" iconBg="rgba(16,185,129,0.14)" iconColor="#10b981" label="Goal Completion" value={`${t.goal_completion_percent}%`} subtitle={`Task completion: ${data.tasks.completion_percent}%`} />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard icon="bi-stars" iconBg="rgba(245,158,11,0.14)" iconColor="#f59e0b" label="Peak Study Time" value={data.most_productive_hour || '—'} subtitle={`Best day: ${data.best_study_day || '—'}`} />
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-8">
          <div className="sf-card p-4 h-100">
            <h5 className="fw-semibold mb-3">Daily Study Trend (minutes)</h5>
            <div style={{ height: 270 }}>
              <Line
                data={{
                  labels: data.daily_trend.map((d) => d.date.slice(5)),
                  datasets: [
                    {
                      label: 'Minutes Studied',
                      data: data.daily_trend.map((d) => d.minutes),
                      borderColor: '#4f46e5',
                      backgroundColor: 'rgba(79,70,229,0.14)',
                      fill: true,
                      tension: 0.3,
                    },
                  ],
                }}
                options={{ responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }}
              />
            </div>
          </div>
        </div>
        <div className="col-lg-4">
          <div className="sf-card p-4 h-100">
            <h5 className="fw-semibold mb-3">Time by Subject</h5>
            <div style={{ height: 250 }}>
              <Doughnut
                data={{
                  labels: data.subject_distribution.length ? data.subject_distribution.map((s) => s.name) : ['No sessions'],
                  datasets: [
                    {
                      data: data.subject_distribution.length ? data.subject_distribution.map((s) => s.minutes) : [1],
                      backgroundColor: data.subject_distribution.length ? data.subject_distribution.map((s) => s.color) : ['#cbd5e1'],
                      borderWidth: 0,
                    },
                  ],
                }}
                options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <div className="sf-card p-4 h-100">
            <h5 className="fw-semibold mb-3">Planned vs. Actual (Last 14 Days)</h5>
            <div style={{ height: 260 }}>
              <Bar
                data={{
                  labels: data.planned_vs_actual.map((x) => x.date.slice(5)),
                  datasets: [
                    { label: 'Planned (m)', data: data.planned_vs_actual.map((x) => x.planned_minutes), backgroundColor: '#94a3b8', borderRadius: 4 },
                    { label: 'Actual (m)', data: data.planned_vs_actual.map((x) => x.actual_minutes), backgroundColor: '#10b981', borderRadius: 4 },
                  ],
                }}
                options={{ responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }}
              />
            </div>
          </div>
        </div>
        <div className="col-lg-5">
          <div className="sf-card p-4 h-100">
            <h5 className="fw-semibold mb-3">Best Days of Week</h5>
            <div style={{ height: 260 }}>
              <Bar
                data={{
                  labels: data.by_weekday.map((x) => x.day),
                  datasets: [
                    { label: 'Minutes', data: data.by_weekday.map((x) => x.minutes), backgroundColor: '#0ea5e9', borderRadius: 5 },
                  ],
                }}
                options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="sf-card p-4">
        <h5 className="fw-semibold mb-3">Hourly Productivity Distribution</h5>
        <div style={{ height: 220 }}>
          <Bar
            data={{
              labels: data.by_hour.map((h) => h.hour),
              datasets: [
                { label: 'Minutes Studied', data: data.by_hour.map((h) => h.minutes), backgroundColor: '#8b5cf6', borderRadius: 3 },
              ],
            }}
            options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }}
          />
        </div>
      </div>
    </div>
  )
}

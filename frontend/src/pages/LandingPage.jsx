import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

const FEATURES = [
  { icon: 'bi-collection', color: '#6366f1', title: 'Subjects & Topics', desc: 'Structure courses into trackable topics with priorities, progress bars, and soft-delete restore.' },
  { icon: 'bi-stopwatch', color: '#0ea5e9', title: 'Server-Backed Timer', desc: 'Stopwatch, Countdown, and Pomodoro sessions with UTC pause ledgers that survive refreshes.' },
  { icon: 'bi-calendar2-week', color: '#10b981', title: 'Smart Study Planner', desc: 'Plan day, week, and month study blocks linked directly to subjects, topics, and reminders.' },
  { icon: 'bi-fire', color: '#f59e0b', title: 'Healthy Streaks', desc: 'Build sustainable consistency with versioned goal history and configurable qualifying days.' },
  { icon: 'bi-graph-up-arrow', color: '#8b5cf6', title: 'Real Analytics', desc: 'Planned vs. actual charts, subject distribution, weekday trends, and peak focus hours.' },
  { icon: 'bi-journal-richtext', color: '#ec4899', title: 'Markdown Journal', desc: 'Organize pinned notes with tags, search, and XSS-safe live Markdown previews.' },
]

const BAR_HEIGHTS = [38, 62, 48, 84, 70, 92, 66]
const BAR_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function LandingPage() {
  const { user } = useAuth()
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="sf-hero-bg min-vh-100 d-flex flex-column">
      <nav className="sf-nav-glass sticky-top">
        <div className="container py-3 d-flex align-items-center justify-content-between">
          <Link to="/" className="d-flex align-items-center gap-2 text-decoration-none fw-bold fs-5 sf-display" style={{ color: 'var(--sf-text)' }}>
            <div className="sf-brand-mark"><i className="bi bi-lightning-charge-fill" /></div>
            <span>StudyFlow</span>
          </Link>
          <div className="d-flex align-items-center gap-2">
            <button type="button" className="btn btn-sm btn-sf-subtle" onClick={toggleTheme} aria-label="Toggle theme">
              <i className={`bi ${theme === 'dark' ? 'bi-sun' : 'bi-moon-stars'}`} />
            </button>
            {user ? (
              <Link to="/dashboard" className="btn btn-sf-primary btn-sm px-3">Open Dashboard →</Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-sf-subtle btn-sm px-3">Sign in</Link>
                <Link to="/register" className="btn btn-sf-primary btn-sm px-3">Get Started</Link>
              </>
            )}
          </div>
        </div>
      </nav>

      <header className="container py-5 mt-lg-2">
        <div className="row align-items-center g-5">
          <div className="col-lg-6 text-center text-lg-start">
            <span className="badge rounded-pill px-3 py-2 mb-3 fw-semibold" style={{ background: 'var(--sf-primary-soft)', color: 'var(--sf-primary)' }}>
              <i className="bi bi-stars me-1" /> Full-Stack Productivity SaaS
            </span>
            <h1 className="display-4 fw-bold mb-3" style={{ lineHeight: 1.08 }}>
              Plan Smarter.<br />
              <span className="sf-grad-text">Study Consistently.</span><br />
              Grow Every Day.
            </h1>
            <p className="lead sf-muted mb-4" style={{ maxWidth: 540 }}>
              Replace scattered to-do lists and unreliable browser timers with one calm,
              data-driven workspace built for deep focus and measurable progress.
            </p>
            <div className="d-flex justify-content-center justify-content-lg-start gap-3 flex-wrap mb-4">
              <Link to={user ? '/dashboard' : '/register'} className="btn btn-sf-primary btn-lg px-4">
                {user ? 'Open Workspace' : 'Start Free Workspace'}
              </Link>
              <Link to="/login" className="btn btn-sf-subtle btn-lg px-4">Sign in</Link>
            </div>
            <div className="d-flex justify-content-center justify-content-lg-start gap-3 small sf-muted flex-wrap">
              <span><i className="bi bi-check-circle-fill text-success me-1" />Private multi-user data</span>
              <span><i className="bi bi-check-circle-fill text-success me-1" />Real MariaDB analytics</span>
              <span><i className="bi bi-check-circle-fill text-success me-1" />Light &amp; Dark mode</span>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="sf-preview-frame p-3 p-sm-4">
              <div className="d-flex align-items-center justify-content-between pb-3 mb-3 border-bottom" style={{ borderColor: 'var(--sf-border)' }}>
                <div className="d-flex align-items-center gap-2">
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#ef4444' }} />
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#f59e0b' }} />
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#10b981' }} />
                  <span className="ms-2 small sf-muted sf-mono">workspace / dashboard</span>
                </div>
                <span className="badge rounded-pill text-bg-success bg-opacity-75 small">
                  <i className="bi bi-record-fill me-1" />Focus Live
                </span>
              </div>

              <div className="row g-2 mb-3">
                {[
                  ['Today Focus', '2h 15m', '#6366f1'],
                  ['Streak', '12 days', '#f59e0b'],
                  ['Goal Met', '92%', '#10b981'],
                ].map(([lbl, val, col]) => (
                  <div key={lbl} className="col-4">
                    <div className="p-2 p-sm-3 rounded-3" style={{ background: 'var(--sf-surface-subtle)' }}>
                      <div className="sf-muted" style={{ fontSize: '0.7rem' }}>{lbl}</div>
                      <div className="fw-bold fs-6 sf-mono" style={{ color: col }}>{val}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-3 mb-3" style={{ background: 'var(--sf-surface-subtle)' }}>
                <div className="d-flex justify-content-between small mb-2">
                  <span className="fw-semibold">Weekly Momentum</span>
                  <span className="sf-muted sf-mono">14.5h total</span>
                </div>
                <div className="d-flex align-items-end justify-content-between gap-2" style={{ height: 104 }}>
                  {BAR_HEIGHTS.map((h, i) => (
                    <div key={BAR_DAYS[i]} className="flex-fill d-flex flex-column align-items-center h-100 justify-content-end gap-1">
                      <div className="w-100" style={{ height: `${h}%` }}>
                        <div className="sf-preview-bar" style={{ opacity: i === 5 ? 1 : 0.72 }} />
                      </div>
                      <span className="sf-muted" style={{ fontSize: '0.68rem' }}>{BAR_DAYS[i]}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="d-flex justify-content-between align-items-center px-3 py-2 rounded-3" style={{ background: 'var(--sf-primary-soft)' }}>
                <div className="small fw-semibold" style={{ color: 'var(--sf-primary)' }}>
                  <i className="bi bi-stopwatch me-1" /> Pomodoro · Algorithms
                </div>
                <span className="sf-mono fw-bold small" style={{ color: 'var(--sf-primary)' }}>18:42 left</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <section className="container py-4">
        <div className="sf-card p-3 p-md-4 d-flex justify-content-center align-items-center gap-3 gap-md-4 flex-wrap small fw-semibold">
          {['Organize', 'Plan', 'Study', 'Record', 'Analyze', 'Improve'].map((step, i, arr) => (
            <div key={step} className="d-flex align-items-center gap-3 gap-md-4">
              <span className="d-inline-flex align-items-center gap-2">
                <span className="rounded-circle d-inline-grid sf-mono" style={{ width: 26, height: 26, placeItems: 'center', fontSize: '0.72rem', background: 'var(--sf-primary-soft)', color: 'var(--sf-primary)' }}>{i + 1}</span>
                {step}
              </span>
              {i < arr.length - 1 && <i className="bi bi-chevron-right sf-muted d-none d-sm-inline" />}
            </div>
          ))}
        </div>
      </section>

      <section className="container py-5">
        <div className="text-center mb-4">
          <h2 className="fw-bold mb-2">Everything you need for focused study</h2>
          <p className="sf-muted mx-auto" style={{ maxWidth: 540 }}>
            Designed with a cohesive system across all 15 modules — from goal history to cross-tab Pomodoro sync.
          </p>
        </div>
        <div className="row g-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="col-md-6 col-lg-4">
              <div className="sf-card sf-card-hover p-4 h-100">
                <div className="sf-stat-icon mb-3" style={{ background: `${f.color}1c`, color: f.color }}>
                  <i className={`bi ${f.icon}`} />
                </div>
                <h5 className="fw-bold mb-2">{f.title}</h5>
                <p className="small sf-muted mb-0">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="container pb-5">
        <div className="sf-welcome-banner text-center py-5">
          <h2 className="fw-bold mb-2 position-relative">Ready to build unstoppable study consistency?</h2>
          <p className="mb-4 position-relative" style={{ opacity: 0.9 }}>Create your private account in seconds and start tracking real study time.</p>
          <Link to={user ? '/dashboard' : '/register'} className="btn btn-light btn-lg px-4 fw-semibold position-relative" style={{ color: '#4338ca' }}>
            {user ? 'Go to Dashboard' : 'Get Started Free'}
          </Link>
        </div>
      </section>

      <footer className="mt-auto py-4 border-top text-center small sf-muted" style={{ borderColor: 'var(--sf-border)' }}>
        StudyFlow — Built with React 19, Bootstrap 5.3.3, Laravel 12 &amp; MariaDB.
      </footer>
    </div>
  )
}

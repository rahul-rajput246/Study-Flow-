import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

const FEATURES = [
  { icon: 'bi-collection', title: 'Subjects & Topics', desc: 'Organize every course into trackable topics with priorities and completion progress.' },
  { icon: 'bi-stopwatch', title: 'Reliable Study Timer', desc: 'Backend-synced Stopwatch, Countdown, and Pomodoro sessions that survive refreshes.' },
  { icon: 'bi-calendar2-week', title: 'Smart Study Planner', desc: 'Schedule daily, weekly, and monthly study blocks linked directly to your subjects.' },
  { icon: 'bi-fire', title: 'Healthy Streaks', desc: 'Build sustainable daily study consistency with configurable qualifying thresholds.' },
  { icon: 'bi-graph-up-arrow', title: 'Deep Analytics', desc: 'Compare planned vs. actual hours, peak study times, and subject distribution.' },
  { icon: 'bi-journal-richtext', title: 'Markdown Journal', desc: 'Write pinned notes, tag takeaways, and attach reflections straight to sessions.' },
]

export default function LandingPage() {
  const { user } = useAuth()
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="sf-hero-bg min-vh-100 d-flex flex-column">
      <nav className="container py-3 d-flex align-items-center justify-content-between">
        <div className="d-flex align-items-center gap-2 fw-bold fs-5">
          <div className="sf-brand-mark">
            <i className="bi bi-lightning-charge-fill" />
          </div>
          <span>StudyFlow</span>
        </div>
        <div className="d-flex align-items-center gap-2">
          <button type="button" className="btn btn-sm btn-sf-subtle" onClick={toggleTheme} aria-label="Toggle theme">
            <i className={`bi ${theme === 'dark' ? 'bi-sun' : 'bi-moon-stars'}`} />
          </button>
          {user ? (
            <Link to="/dashboard" className="btn btn-sf-primary btn-sm px-3">
              Open Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-sf-subtle btn-sm px-3">
                Sign in
              </Link>
              <Link to="/register" className="btn btn-sf-primary btn-sm px-3">
                Get Started
              </Link>
            </>
          )}
        </div>
      </nav>

      <header className="container py-5 my-lg-4 text-center">
        <span className="badge rounded-pill px-3 py-2 mb-3" style={{ background: 'var(--sf-primary-soft)', color: 'var(--sf-primary)' }}>
          Multi-User Study Productivity Platform
        </span>
        <h1 className="display-4 fw-bold tracking-tight mb-3">
          Plan Smarter. Study Consistently.<br className="d-none d-md-inline" /> Grow Every Day.
        </h1>
        <p className="lead sf-muted mx-auto mb-4" style={{ maxWidth: 640 }}>
          Organize subjects, schedule focus blocks, record real study time with a server-backed timer,
          and turn daily consistency into measurable progress.
        </p>
        <div className="d-flex justify-content-center gap-3 flex-wrap">
          <Link to={user ? '/dashboard' : '/register'} className="btn btn-sf-primary btn-lg px-4">
            {user ? 'Go to Dashboard' : 'Create Free Account'}
          </Link>
          <Link to="/login" className="btn btn-sf-subtle btn-lg px-4">
            Sign in
          </Link>
        </div>
        <div className="d-flex justify-content-center gap-4 mt-4 small sf-muted flex-wrap">
          <span><i className="bi bi-check2 text-success me-1" />Organize</span>
          <span><i className="bi bi-arrow-right me-1" />Plan</span>
          <span><i className="bi bi-arrow-right me-1" />Study</span>
          <span><i className="bi bi-arrow-right me-1" />Record</span>
          <span><i className="bi bi-arrow-right me-1" />Analyze</span>
          <span><i className="bi bi-arrow-right me-1" />Improve</span>
        </div>
      </header>

      <section className="container pb-5">
        <div className="row g-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="col-md-6 col-lg-4">
              <div className="sf-card p-4 h-100">
                <div className="sf-stat-icon mb-3" style={{ background: 'var(--sf-primary-soft)', color: 'var(--sf-primary)' }}>
                  <i className={`bi ${f.icon}`} />
                </div>
                <h5 className="fw-semibold mb-2">{f.title}</h5>
                <p className="small sf-muted mb-0">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-auto py-4 border-top text-center small sf-muted" style={{ borderColor: 'var(--sf-border)' }}>
        StudyFlow — Built with React 19, Bootstrap 5.3, Laravel 12 &amp; MariaDB.
      </footer>
    </div>
  )
}

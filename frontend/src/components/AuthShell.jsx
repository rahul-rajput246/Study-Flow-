import { Link } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'

export default function AuthShell({ title, subtitle, children, footer }) {
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="sf-auth-wrap">
      <aside className="sf-auth-side">
        <div className="position-relative">
          <Link to="/" className="d-inline-flex align-items-center gap-2 text-decoration-none text-white mb-5">
            <div className="sf-brand-mark"><i className="bi bi-lightning-charge-fill" /></div>
            <span className="fw-bold fs-4 sf-display">StudyFlow</span>
          </Link>

          <h2 className="display-6 fw-bold mb-3 sf-display" style={{ maxWidth: 460 }}>
            Plan Smarter. Study Consistently. Grow Every Day.
          </h2>
          <p className="mb-4" style={{ color: 'rgba(226, 232, 240, 0.78)', maxWidth: 440 }}>
            Your private workspace for structured subjects, server-verified focus timers,
            historical goal tracking, and clear productivity analytics.
          </p>

          <div className="d-flex flex-column gap-3 mt-4" style={{ maxWidth: 420 }}>
            {[
              ['bi-shield-lock', 'Multi-user data isolation enforced by Laravel Sanctum'],
              ['bi-stopwatch', 'Authoritative UTC timestamps survive browser refreshes'],
              ['bi-graph-up-arrow', 'Planned vs. actual charts computed from real sessions'],
            ].map(([icon, text]) => (
              <div key={text} className="d-flex align-items-center gap-3">
                <div
                  className="rounded-3 d-grid flex-shrink-0"
                  style={{ width: 38, height: 38, placeItems: 'center', background: 'rgba(255,255,255,0.1)' }}
                >
                  <i className={`bi ${icon} text-info`} />
                </div>
                <span className="small" style={{ color: 'rgba(241, 245, 249, 0.9)' }}>{text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="position-relative pt-4 border-top" style={{ borderColor: 'rgba(255,255,255,0.12)' }}>
          <div className="d-flex gap-4 small">
            <div><strong className="d-block fs-5">15</strong><span style={{ color: 'rgba(203,213,225,0.72)' }}>Core Modules</span></div>
            <div><strong className="d-block fs-5">68</strong><span style={{ color: 'rgba(203,213,225,0.72)' }}>REST Endpoints</span></div>
            <div><strong className="d-block fs-5">100%</strong><span style={{ color: 'rgba(203,213,225,0.72)' }}>Real DB Metrics</span></div>
          </div>
        </div>
      </aside>

      <main className="sf-auth-form-pane position-relative">
        <button
          type="button"
          className="btn btn-sm btn-sf-subtle position-absolute top-0 end-0 m-3"
          onClick={toggleTheme}
          aria-label="Toggle theme"
        >
          <i className={`bi ${theme === 'dark' ? 'bi-sun' : 'bi-moon-stars'}`} />
        </button>

        <div className="sf-card p-4 p-sm-5 w-100" style={{ maxWidth: 455 }}>
          <Link to="/" className="d-inline-flex d-lg-none align-items-center gap-2 text-decoration-none mb-4" style={{ color: 'var(--sf-text)' }}>
            <div className="sf-brand-mark"><i className="bi bi-lightning-charge-fill" /></div>
            <span className="fw-bold fs-5 sf-display">StudyFlow</span>
          </Link>

          <h3 className="fw-bold mb-1">{title}</h3>
          <p className="small sf-muted mb-4">{subtitle}</p>
          {children}
          {footer && <div className="text-center small sf-muted mt-4">{footer}</div>}
        </div>
      </main>
    </div>
  )
}

import { Link } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'

export default function AuthShell({ title, subtitle, children, footer }) {
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="sf-hero-bg min-vh-100 d-flex align-items-center justify-content-center p-3 position-relative">
      <button
        type="button"
        className="btn btn-sm btn-sf-subtle position-fixed top-0 end-0 m-3"
        onClick={toggleTheme}
        aria-label="Toggle theme"
        title="Toggle light/dark mode"
      >
        <i className={`bi ${theme === 'dark' ? 'bi-sun-fill' : 'bi-moon-stars-fill'}`} />
      </button>

      <div className="sf-card p-4 p-sm-5 w-100" style={{ maxWidth: 430 }}>
        <div className="text-center mb-4">
          <Link
            to="/"
            className="d-inline-flex align-items-center gap-2 text-decoration-none mb-3"
            style={{ color: 'var(--sf-text)' }}
          >
            <div className="sf-brand-mark"><i className="bi bi-lightning-charge-fill" /></div>
            <span className="fw-bold fs-4 sf-display">StudyFlow</span>
          </Link>
          <h4 className="fw-bold mb-1">{title}</h4>
          <p className="small sf-muted mb-0">{subtitle}</p>
        </div>

        {children}

        {footer && <div className="text-center small sf-muted mt-4">{footer}</div>}
      </div>
    </div>
  )
}

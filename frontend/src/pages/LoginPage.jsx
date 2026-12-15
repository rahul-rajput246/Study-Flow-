import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { extractErrorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function LoginPage() {
  const { login } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '', remember: true })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(form)
      toast.success('Welcome back to StudyFlow!')
      const dest = location.state?.from?.pathname || '/dashboard'
      navigate(dest, { replace: true })
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="sf-hero-bg min-vh-100 d-flex align-items-center justify-content-center p-3">
      <div className="sf-card p-4 p-sm-5 w-100" style={{ maxWidth: 440 }}>
        <Link to="/" className="d-flex align-items-center gap-2 text-decoration-none mb-4" style={{ color: 'var(--sf-text)' }}>
          <div className="sf-brand-mark"><i className="bi bi-lightning-charge-fill" /></div>
          <span className="fw-bold fs-5">StudyFlow</span>
        </Link>

        <h3 className="fw-bold mb-1">Sign in</h3>
        <p className="small sf-muted mb-4">Continue your study plan and focus streaks.</p>

        {error && <div className="alert alert-danger py-2 small">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label small fw-medium">Email</label>
            <input
              type="email"
              className="form-control"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="mb-3">
            <div className="d-flex justify-content-between align-items-center">
              <label className="form-label small fw-medium mb-1">Password</label>
              <Link to="/forgot-password" className="small text-decoration-none">Forgot?</Link>
            </div>
            <input
              type="password"
              className="form-control"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          <div className="form-check mb-4">
            <input
              id="rememberMe"
              type="checkbox"
              className="form-check-input"
              checked={form.remember}
              onChange={(e) => setForm({ ...form, remember: e.target.checked })}
            />
            <label className="form-check-label small sf-muted" htmlFor="rememberMe">
              Keep me signed in on this device
            </label>
          </div>
          <button type="submit" className="btn btn-sf-primary w-100 py-2" disabled={busy}>
            {busy ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="small sf-muted text-center mt-4 mb-0">
          New to StudyFlow? <Link to="/register" className="text-decoration-none fw-medium">Create an account</Link>
        </p>
      </div>
    </div>
  )
}

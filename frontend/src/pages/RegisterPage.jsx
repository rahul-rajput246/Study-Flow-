import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { extractErrorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function RegisterPage() {
  const { register } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const detectedTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
    timezone: detectedTz,
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password !== form.password_confirmation) {
      setError('Passwords do not match.')
      return
    }
    setBusy(true)
    try {
      await register(form)
      toast.success('Account created! Welcome to StudyFlow.')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to register. Please check your details.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="sf-hero-bg min-vh-100 d-flex align-items-center justify-content-center p-3">
      <div className="sf-card p-4 p-sm-5 w-100" style={{ maxWidth: 460 }}>
        <Link to="/" className="d-flex align-items-center gap-2 text-decoration-none mb-4" style={{ color: 'var(--sf-text)' }}>
          <div className="sf-brand-mark"><i className="bi bi-lightning-charge-fill" /></div>
          <span className="fw-bold fs-5">StudyFlow</span>
        </Link>

        <h3 className="fw-bold mb-1">Create your account</h3>
        <p className="small sf-muted mb-4">Your private workspace for schedules, focus sessions, and analytics.</p>

        {error && <div className="alert alert-danger py-2 small">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label small fw-medium">Full name</label>
            <input
              type="text"
              className="form-control"
              required
              placeholder="Rahul Sharma"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="mb-3">
            <label className="form-label small fw-medium">Email</label>
            <input
              type="email"
              className="form-control"
              required
              autoComplete="email"
              placeholder="rahul@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="row g-2 mb-3">
            <div className="col-sm-6">
              <label className="form-label small fw-medium">Password</label>
              <input
                type="password"
                className="form-control"
                required
                minLength={8}
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <div className="col-sm-6">
              <label className="form-label small fw-medium">Confirm password</label>
              <input
                type="password"
                className="form-control"
                required
                minLength={8}
                autoComplete="new-password"
                value={form.password_confirmation}
                onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })}
              />
            </div>
          </div>
          <div className="mb-4">
            <label className="form-label small fw-medium">Timezone</label>
            <input
              type="text"
              className="form-control"
              value={form.timezone}
              onChange={(e) => setForm({ ...form, timezone: e.target.value })}
            />
            <div className="form-text small sf-muted">Auto-detected for accurate daily goals and streaks.</div>
          </div>
          <button type="submit" className="btn btn-sf-primary w-100 py-2" disabled={busy}>
            {busy ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="small sf-muted text-center mt-4 mb-0">
          Already have an account? <Link to="/login" className="text-decoration-none fw-medium">Sign in</Link>
        </p>
      </div>
    </div>
  )
}

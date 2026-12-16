import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { extractErrorMessage } from '../api/client'
import AuthShell from '../components/AuthShell'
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
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue your study schedule and streaks."
      footer={<>New to StudyFlow? <Link to="/register" className="text-decoration-none fw-semibold">Create an account</Link></>}
    >
      {error && <div className="alert alert-danger py-2 small rounded-3">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label className="form-label small fw-medium">Email</label>
          <div className="input-group">
            <span className="input-group-text"><i className="bi bi-envelope" /></span>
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
        </div>
        <div className="mb-3">
          <div className="d-flex justify-content-between align-items-center">
            <label className="form-label small fw-medium mb-1">Password</label>
            <Link to="/forgot-password" className="small text-decoration-none">Forgot?</Link>
          </div>
          <div className="input-group">
            <span className="input-group-text"><i className="bi bi-lock" /></span>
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
          {busy ? 'Signing in...' : 'Sign in to StudyFlow'}
        </button>
      </form>
    </AuthShell>
  )
}

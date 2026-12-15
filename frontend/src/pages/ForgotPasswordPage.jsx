import { useState } from 'react'
import { Link } from 'react-router-dom'
import api, { ensureCsrfCookie, extractErrorMessage } from '../api/client'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSent('')
    setBusy(true)
    try {
      await ensureCsrfCookie()
      const { data } = await api.post('/auth/forgot-password', { email })
      setSent(data.message)
    } catch (err) {
      setError(extractErrorMessage(err))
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
        <h3 className="fw-bold mb-1">Reset password</h3>
        <p className="small sf-muted mb-4">Enter your email and we will send a password reset link (logged locally in dev).</p>

        {error && <div className="alert alert-danger py-2 small">{error}</div>}
        {sent && <div className="alert alert-success py-2 small">{sent}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label small fw-medium">Email</label>
            <input
              type="email"
              className="form-control"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-sf-primary w-100 py-2" disabled={busy}>
            {busy ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>

        <p className="small sf-muted text-center mt-4 mb-0">
          <Link to="/login" className="text-decoration-none">Back to sign in</Link>
        </p>
      </div>
    </div>
  )
}

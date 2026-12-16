import { useState } from 'react'
import { Link } from 'react-router-dom'
import api, { ensureCsrfCookie, extractErrorMessage } from '../api/client'
import AuthShell from '../components/AuthShell'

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
    <AuthShell
      title="Reset password"
      subtitle="Enter your email and we will send a reset link (logged locally in dev)."
      footer={<Link to="/login" className="text-decoration-none">Back to sign in</Link>}
    >
      {error && <div className="alert alert-danger py-2 small rounded-3">{error}</div>}
      {sent && <div className="alert alert-success py-2 small rounded-3">{sent}</div>}
      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label className="form-label small fw-medium">Email</label>
          <input type="email" className="form-control" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <button type="submit" className="btn btn-sf-primary w-100 py-2" disabled={busy}>
          {busy ? 'Sending...' : 'Send Reset Link'}
        </button>
      </form>
    </AuthShell>
  )
}

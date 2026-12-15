import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import api, { ensureCsrfCookie, extractErrorMessage } from '../api/client'
import { useToast } from '../context/ToastContext'

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()

  const [form, setForm] = useState({
    token: params.get('token') || '',
    email: params.get('email') || '',
    password: '',
    password_confirmation: '',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await ensureCsrfCookie()
      await api.post('/auth/reset-password', form)
      toast.success('Password updated! Please sign in.')
      navigate('/login')
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="sf-hero-bg min-vh-100 d-flex align-items-center justify-content-center p-3">
      <div className="sf-card p-4 p-sm-5 w-100" style={{ maxWidth: 440 }}>
        <h3 className="fw-bold mb-1">Choose new password</h3>
        <p className="small sf-muted mb-4">Enter your reset token, email, and a new password.</p>
        {error && <div className="alert alert-danger py-2 small">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label small fw-medium">Email</label>
            <input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="mb-3">
            <label className="form-label small fw-medium">Reset Token</label>
            <input type="text" className="form-control" required value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} />
          </div>
          <div className="mb-3">
            <label className="form-label small fw-medium">New Password</label>
            <input type="password" className="form-control" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div className="mb-4">
            <label className="form-label small fw-medium">Confirm Password</label>
            <input type="password" className="form-control" required minLength={8} value={form.password_confirmation} onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-sf-primary w-100" disabled={busy}>
            {busy ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>
        <p className="small text-center mt-3 mb-0"><Link to="/login">Back to sign in</Link></p>
      </div>
    </div>
  )
}

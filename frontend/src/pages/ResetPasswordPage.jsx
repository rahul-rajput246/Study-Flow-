import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import api, { ensureCsrfCookie, extractErrorMessage } from '../api/client'
import AuthShell from '../components/AuthShell'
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
    <AuthShell
      title="Choose new password"
      subtitle="Enter your reset token, email, and new secure password."
      footer={<Link to="/login" className="text-decoration-none">Back to sign in</Link>}
    >
      {error && <div className="alert alert-danger py-2 small rounded-3">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label className="form-label small fw-medium">Email</label>
          <input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="mb-3">
          <label className="form-label small fw-medium">Reset Token</label>
          <input type="text" className="form-control sf-mono" required value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} />
        </div>
        <div className="mb-3">
          <label className="form-label small fw-medium">New Password</label>
          <input type="password" className="form-control" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <div className="mb-4">
          <label className="form-label small fw-medium">Confirm Password</label>
          <input type="password" className="form-control" required minLength={8} value={form.password_confirmation} onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })} />
        </div>
        <button type="submit" className="btn btn-sf-primary w-100 py-2" disabled={busy}>
          {busy ? 'Resetting...' : 'Reset Password'}
        </button>
      </form>
    </AuthShell>
  )
}

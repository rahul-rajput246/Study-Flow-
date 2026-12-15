import { useEffect, useState } from 'react'
import api, { extractErrorMessage } from '../api/client'
import { LoadingSpinner } from '../components/UI'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function ProfilePage() {
  const { user, setUser } = useAuth()
  const toast = useToast()
  const [profile, setProfile] = useState({ name: user?.name || '', email: user?.email || '' })
  const [pw, setPw] = useState({ current_password: '', password: '', password_confirmation: '' })
  const [achievements, setAchievements] = useState([])
  const [loadingAch, setLoadingAch] = useState(true)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      .get('/achievements')
      .then((res) => setAchievements(res.data.data || []))
      .catch(() => {})
      .finally(() => setLoadingAch(false))
  }, [])

  const saveProfile = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const { data } = await api.put('/profile', profile)
      setUser(data.data)
      toast.success('Profile updated.')
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const uploadAvatar = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const fd = new FormData()
    fd.append('avatar', file)
    try {
      const { data } = await api.post('/profile/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setUser(data.data)
      toast.success('Profile photo updated.')
    } catch (err) {
      toast.error(extractErrorMessage(err))
    }
  }

  const changePw = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await api.put('/profile/password', pw)
      setPw({ current_password: '', password: '', password_confirmation: '' })
      toast.success('Password changed.')
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="mb-4">
        <h3 className="fw-bold mb-0">Profile &amp; Achievements</h3>
        <p className="small sf-muted mb-0">Manage your account details and view earned consistency milestones.</p>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-6">
          <form className="sf-card p-4 h-100" onSubmit={saveProfile}>
            <h5 className="fw-semibold mb-3">Profile Information</h5>
            <div className="d-flex align-items-center gap-3 mb-3">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt={user.name} className="sf-avatar" style={{ width: 64, height: 64 }} />
              ) : (
                <span className="sf-avatar" style={{ width: 64, height: 64, fontSize: '1.3rem' }}>
                  {(user?.name || 'S')[0].toUpperCase()}
                </span>
              )}
              <div>
                <label className="btn btn-sm btn-sf-subtle mb-1">
                  Upload Photo
                  <input type="file" accept="image/*" hidden onChange={uploadAvatar} />
                </label>
                <div className="sf-muted" style={{ fontSize: '0.75rem' }}>JPG, PNG, or WebP (max 2MB)</div>
              </div>
            </div>
            <div className="mb-3">
              <label className="form-label small fw-medium">Full name</label>
              <input type="text" className="form-control" required value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
            </div>
            <div className="mb-3">
              <label className="form-label small fw-medium">Email</label>
              <input type="email" className="form-control" required value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-sf-primary btn-sm" disabled={busy}>Save Profile</button>
          </form>
        </div>

        <div className="col-lg-6">
          <form className="sf-card p-4 h-100" onSubmit={changePw}>
            <h5 className="fw-semibold mb-3">Change Password</h5>
            <div className="mb-3">
              <label className="form-label small fw-medium">Current password</label>
              <input type="password" className="form-control" required value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} />
            </div>
            <div className="mb-3">
              <label className="form-label small fw-medium">New password</label>
              <input type="password" className="form-control" required minLength={8} value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} />
            </div>
            <div className="mb-3">
              <label className="form-label small fw-medium">Confirm new password</label>
              <input type="password" className="form-control" required minLength={8} value={pw.password_confirmation} onChange={(e) => setPw({ ...pw, password_confirmation: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-sf-primary btn-sm" disabled={busy}>Update Password</button>
          </form>
        </div>
      </div>

      <div className="sf-card p-4">
        <h5 className="fw-semibold mb-3">Achievements &amp; Badges</h5>
        {loadingAch ? (
          <LoadingSpinner />
        ) : (
          <div className="row g-3">
            {achievements.map((a) => (
              <div key={a.id} className="col-md-6 col-xl-4">
                <div className="p-3 rounded h-100" style={{ background: 'var(--sf-surface-subtle)', opacity: a.unlocked ? 1 : 0.72 }}>
                  <div className="d-flex align-items-center gap-3 mb-2">
                    <div
                      className="sf-stat-icon"
                      style={{
                        background: a.unlocked ? 'rgba(16,185,129,0.18)' : 'var(--sf-border)',
                        color: a.unlocked ? '#10b981' : 'var(--sf-text-muted)',
                      }}
                    >
                      <i className={`bi ${a.icon}`} />
                    </div>
                    <div>
                      <div className="fw-semibold small">{a.title}</div>
                      <div className="sf-muted" style={{ fontSize: '0.75rem' }}>{a.description}</div>
                    </div>
                  </div>
                  <div className="d-flex justify-content-between small sf-muted mb-1">
                    <span>{a.progress_value} / {a.threshold}</span>
                    <span>{a.unlocked ? 'Unlocked ✅' : `${a.progress_percent}%`}</span>
                  </div>
                  <div className="progress" style={{ height: 5 }}>
                    <div className={`progress-bar ${a.unlocked ? 'bg-success' : ''}`} style={{ width: `${a.progress_percent}%` }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

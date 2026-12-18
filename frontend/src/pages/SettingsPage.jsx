import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api, { extractErrorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useToast } from '../context/ToastContext'
import { toLocalDateStr } from '../components/UI'

const DAY_LABELS = [
  [1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun'],
]

export default function SettingsPage() {
  const { user, setUser, logout } = useAuth()
  const { setTheme } = useTheme()
  const toast = useToast()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    theme: user?.theme || 'light',
    timezone: user?.timezone || 'UTC',
    week_starts_on: user?.week_starts_on ?? 1,
    preferred_study_days: user?.preferred_study_days || [1, 2, 3, 4, 5, 6],
    qualifying_day_minutes: user?.qualifying_day_minutes || 20,
    pomodoro_focus_minutes: user?.pomodoro_focus_minutes || 25,
    pomodoro_short_break_minutes: user?.pomodoro_short_break_minutes || 5,
    pomodoro_long_break_minutes: user?.pomodoro_long_break_minutes || 15,
    pomodoro_cycles_before_long: user?.pomodoro_cycles_before_long || 4,
  })
  const [deletePw, setDeletePw] = useState('')
  const [busy, setBusy] = useState(false)

  const toggleDay = (d) => {
    setForm((prev) => ({
      ...prev,
      preferred_study_days: prev.preferred_study_days.includes(d)
        ? prev.preferred_study_days.filter((x) => x !== d)
        : [...prev.preferred_study_days, d],
    }))
  }

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const { data } = await api.put('/settings', form)
      setUser(data.data)
      setTheme(form.theme)
      toast.success('Settings saved.')
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const handleExport = async () => {
    try {
      const { data } = await api.get('/export')
      const blob = new Blob([JSON.stringify(data.data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `studyflow-export-${toLocalDateStr(new Date())}.json`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Export downloaded.')
    } catch (err) {
      toast.error(extractErrorMessage(err))
    }
  }

  const handleDeleteAccount = async (e) => {
    e.preventDefault()
    if (!window.confirm('This permanently deletes your account and all StudyFlow data. Continue?')) return
    setBusy(true)
    try {
      await api.delete('/profile', { data: { password: deletePw } })
      await logout()
      toast.info('Your account has been permanently deleted.')
      navigate('/')
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="mb-4">
        <h3 className="fw-bold mb-0">Settings &amp; Personalization</h3>
        <p className="small sf-muted mb-0">Customize themes, timezone, Pomodoro intervals, and export your data.</p>
      </div>

      <form className="sf-card p-4 mb-4" onSubmit={save}>
        <div className="row g-3">
          <div className="col-md-4">
            <label className="form-label small fw-medium">Theme</label>
            <select className="form-select" value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })}>
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-medium">Timezone</label>
            <input type="text" className="form-control" value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} />
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-medium">Week starts on</label>
            <select className="form-select" value={form.week_starts_on} onChange={(e) => setForm({ ...form, week_starts_on: Number(e.target.value) })}>
              <option value={1}>Monday</option>
              <option value={0}>Sunday</option>
            </select>
          </div>

          <div className="col-12">
            <label className="form-label small fw-medium">Preferred Study Days</label>
            <div className="d-flex gap-2 flex-wrap">
              {DAY_LABELS.map(([num, lbl]) => (
                <button
                  key={num}
                  type="button"
                  className={`btn btn-sm ${form.preferred_study_days.includes(num) ? 'btn-sf-primary' : 'btn-sf-subtle'}`}
                  onClick={() => toggleDay(num)}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="col-12"><hr style={{ borderColor: 'var(--sf-border)' }} /></div>

          <div className="col-sm-6 col-md-3">
            <label className="form-label small fw-medium">Pomodoro focus (m)</label>
            <input type="number" min="10" max="120" className="form-control" value={form.pomodoro_focus_minutes} onChange={(e) => setForm({ ...form, pomodoro_focus_minutes: Number(e.target.value) })} />
          </div>
          <div className="col-sm-6 col-md-3">
            <label className="form-label small fw-medium">Short break (m)</label>
            <input type="number" min="1" max="30" className="form-control" value={form.pomodoro_short_break_minutes} onChange={(e) => setForm({ ...form, pomodoro_short_break_minutes: Number(e.target.value) })} />
          </div>
          <div className="col-sm-6 col-md-3">
            <label className="form-label small fw-medium">Long break (m)</label>
            <input type="number" min="5" max="60" className="form-control" value={form.pomodoro_long_break_minutes} onChange={(e) => setForm({ ...form, pomodoro_long_break_minutes: Number(e.target.value) })} />
          </div>
          <div className="col-sm-6 col-md-3">
            <label className="form-label small fw-medium">Streak min (m/day)</label>
            <input type="number" min="5" max="240" className="form-control" value={form.qualifying_day_minutes} onChange={(e) => setForm({ ...form, qualifying_day_minutes: Number(e.target.value) })} />
          </div>
        </div>
        <button type="submit" className="btn btn-sf-primary mt-4" disabled={busy}>
          {busy ? 'Saving...' : 'Save Preferences'}
        </button>
      </form>

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="sf-card p-4 h-100">
            <h5 className="fw-semibold mb-2">Export Your Data</h5>
            <p className="small sf-muted">Download all subjects, topics, schedules, study sessions, tasks, goals, notes, and achievements as JSON.</p>
            <button type="button" className="btn btn-sf-subtle" onClick={handleExport}>
              <i className="bi bi-download me-1" /> Export JSON Archive
            </button>
          </div>
        </div>
        <div className="col-lg-6">
          <form className="sf-card p-4 h-100 border-danger" onSubmit={handleDeleteAccount}>
            <h5 className="fw-semibold text-danger mb-2">Danger Zone — Delete Account</h5>
            <p className="small sf-muted">Confirm your password to permanently delete your account and all private data.</p>
            <div className="d-flex gap-2">
              <input type="password" className="form-control form-control-sm" required placeholder="Current password" value={deletePw} onChange={(e) => setDeletePw(e.target.value)} />
              <button type="submit" className="btn btn-danger btn-sm text-nowrap" disabled={busy}>Delete Account</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

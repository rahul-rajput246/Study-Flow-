import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useToast } from '../context/ToastContext'

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard', icon: 'bi-grid-1x2-fill', text: 'Dashboard' },
      { to: '/timer', icon: 'bi-stopwatch-fill', text: 'Study Timer' },
      { to: '/planner', icon: 'bi-calendar2-week-fill', text: 'Study Planner' },
    ],
  },
  {
    label: 'Learning',
    items: [
      { to: '/subjects', icon: 'bi-collection-fill', text: 'Subjects' },
      { to: '/tasks', icon: 'bi-check2-square', text: 'Tasks' },
      { to: '/notes', icon: 'bi-journal-richtext', text: 'Notes & Journal' },
      { to: '/calendar', icon: 'bi-calendar3', text: 'Calendar' },
    ],
  },
  {
    label: 'Growth',
    items: [
      { to: '/goals', icon: 'bi-bullseye', text: 'Goals & Streaks' },
      { to: '/analytics', icon: 'bi-graph-up-arrow', text: 'Analytics' },
      { to: '/notifications', icon: 'bi-bell-fill', text: 'Notifications' },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/profile', icon: 'bi-person-badge-fill', text: 'Profile & Badges' },
      { to: '/settings', icon: 'bi-sliders', text: 'Settings' },
    ],
  },
]

export default function Layout() {
  const { user, setUser, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const toast = useToast()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const [hasActiveTimer, setHasActiveTimer] = useState(false)

  useEffect(() => {
    let alive = true
    const loadMeta = async () => {
      try {
        const [nRes, tRes] = await Promise.all([
          api.get('/notifications?unread_only=1'),
          api.get('/study-sessions/active'),
        ])
        if (!alive) return
        setUnread(nRes.data?.meta?.unread_count ?? 0)
        setHasActiveTimer(Boolean(tRes.data?.data))
      } catch {
        // silent poll
      }
    }
    loadMeta()
    const id = window.setInterval(loadMeta, 60000)
    return () => {
      alive = false
      window.clearInterval(id)
    }
  }, [])

  const handleToggleTheme = async () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    toggleTheme()
    try {
      const { data } = await api.put('/settings', { theme: next })
      setUser(data.data)
    } catch {
      // keep local toggle if request fails
    }
  }

  const handleLogout = async () => {
    await logout()
    toast.info('Signed out safely.')
    navigate('/login')
  }

  const initials = (user?.name || 'S')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const todayLabel = new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })

  return (
    <div className="sf-shell">
      <div
        className={`sf-sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sf-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <NavLink to="/dashboard" className="sf-brand" onClick={() => setSidebarOpen(false)}>
          <div className="sf-brand-mark"><i className="bi bi-lightning-charge-fill" /></div>
          <span>StudyFlow</span>
        </NavLink>

        <nav className="sf-sidebar-nav flex-grow-1 pb-2">
          {NAV_GROUPS.map((g) => (
            <div key={g.label}>
              <div className="sf-nav-section">{g.label}</div>
              {g.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) => `sf-nav-link ${isActive ? 'active' : ''}`}
                >
                  <i className={`bi ${item.icon}`} />
                  <span className="flex-grow-1 text-truncate">{item.text}</span>
                  {item.to === '/notifications' && unread > 0 && (
                    <span className="badge rounded-pill text-bg-danger">{unread}</span>
                  )}
                  {item.to === '/timer' && hasActiveTimer && (
                    <span className="badge rounded-pill text-bg-success">Live</span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="p-2 px-3 pb-3 border-top" style={{ borderColor: 'var(--sf-border)' }}>
          <div className="sf-user-card p-2 rounded-3 mb-2 d-flex align-items-center gap-2">
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt={user.name} className="sf-avatar" />
            ) : (
              <span className="sf-avatar">{initials}</span>
            )}
            <div className="min-w-0 flex-grow-1 overflow-hidden">
              <div className="small fw-semibold text-truncate">{user?.name}</div>
              <div className="sf-muted text-truncate" style={{ fontSize: '0.7rem' }} title={user?.email}>
                {user?.email}
              </div>
            </div>
          </div>
          <div className="d-flex gap-2">
            <a
              href="http://127.0.0.1:8000/"
              target="_blank"
              rel="noreferrer"
              className="btn btn-sm btn-sf-subtle flex-fill"
              title="Open Laravel API Console"
            >
              <i className="bi bi-hdd-network me-1" /> API
            </a>
            <button type="button" className="btn btn-sm btn-sf-subtle flex-fill" onClick={handleLogout}>
              <i className="bi bi-box-arrow-right me-1" /> Sign out
            </button>
          </div>
        </div>
      </aside>

      <div className="sf-main">
        <header className="sf-topbar">
          <div className="d-flex align-items-center gap-3">
            <button
              type="button"
              className="btn btn-sf-subtle btn-sm d-lg-none"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
            >
              <i className="bi bi-list fs-5" />
            </button>
            <div className="d-none d-sm-flex align-items-center gap-2">
              <span className="sf-date-chip sf-mono">
                <i className="bi bi-calendar3 me-1" />{todayLabel}
              </span>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <NavLink to="/timer" className="btn btn-sm btn-sf-primary px-3">
              <i className={`bi ${hasActiveTimer ? 'bi-record-circle' : 'bi-play-fill'} me-1`} />
              {hasActiveTimer ? 'Active Timer' : 'Start Focus'}
            </NavLink>
            <button
              type="button"
              className="btn btn-sm btn-sf-subtle"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle theme"
              onClick={handleToggleTheme}
            >
              <i className={`bi ${theme === 'dark' ? 'bi-sun-fill text-warning' : 'bi-moon-stars-fill'}`} />
            </button>
            <NavLink to="/notifications" className="btn btn-sm btn-sf-subtle position-relative" aria-label="Notifications">
              <i className="bi bi-bell-fill" />
              {unread > 0 && (
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </NavLink>
          </div>
        </header>

        <main className="sf-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

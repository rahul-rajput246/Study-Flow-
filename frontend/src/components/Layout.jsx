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
      { to: '/dashboard', icon: 'bi-grid-1x2', text: 'Dashboard' },
      { to: '/timer', icon: 'bi-stopwatch', text: 'Study Timer' },
      { to: '/planner', icon: 'bi-calendar2-week', text: 'Study Planner' },
    ],
  },
  {
    label: 'Learning',
    items: [
      { to: '/subjects', icon: 'bi-collection', text: 'Subjects' },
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
      { to: '/notifications', icon: 'bi-bell', text: 'Notifications' },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/profile', icon: 'bi-person-circle', text: 'Profile & Badges' },
      { to: '/settings', icon: 'bi-gear', text: 'Settings' },
    ],
  },
]

export default function Layout() {
  const { user, logout } = useAuth()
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

  return (
    <div className="sf-shell">
      <div
        className={`sf-sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sf-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <NavLink to="/dashboard" className="sf-brand" onClick={() => setSidebarOpen(false)}>
          <div className="sf-brand-mark">
            <i className="bi bi-lightning-charge-fill" />
          </div>
          <span>StudyFlow</span>
        </NavLink>

        <nav className="flex-grow-1 pb-3">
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
                  <span className="flex-grow-1">{item.text}</span>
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

        <div className="p-3 border-top" style={{ borderColor: 'var(--sf-border)' }}>
          <div className="d-flex align-items-center gap-2 mb-2">
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt={user.name} className="sf-avatar" />
            ) : (
              <span className="sf-avatar">{initials}</span>
            )}
            <div className="min-w-0 flex-grow-1">
              <div className="small fw-semibold text-truncate">{user?.name}</div>
              <div className="sf-muted text-truncate" style={{ fontSize: '0.75rem' }}>
                {user?.email}
              </div>
            </div>
          </div>
          <button type="button" className="btn btn-sm btn-sf-subtle w-100" onClick={handleLogout}>
            <i className="bi bi-box-arrow-right me-1" /> Sign out
          </button>
        </div>
      </aside>

      <div className="sf-main">
        <header className="sf-topbar">
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-sf-subtle btn-sm d-lg-none"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
            >
              <i className="bi bi-list fs-5" />
            </button>
            <span className="small sf-muted d-none d-sm-inline">
              Plan Smarter. Study Consistently. Grow Every Day.
            </span>
          </div>

          <div className="d-flex align-items-center gap-2">
            <NavLink to="/timer" className="btn btn-sm btn-sf-primary">
              <i className="bi bi-play-fill me-1" />
              {hasActiveTimer ? 'Active Timer' : 'Start Session'}
            </NavLink>
            <button
              type="button"
              className="btn btn-sm btn-sf-subtle"
              title="Toggle theme"
              aria-label="Toggle theme"
              onClick={toggleTheme}
            >
              <i className={`bi ${theme === 'dark' ? 'bi-sun' : 'bi-moon-stars'}`} />
            </button>
            <NavLink to="/notifications" className="btn btn-sm btn-sf-subtle position-relative" aria-label="Notifications">
              <i className="bi bi-bell" />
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

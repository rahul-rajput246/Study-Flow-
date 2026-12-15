import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import api, { ensureCsrfCookie } from '../api/client'
import { useTheme } from './ThemeContext'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const { setTheme } = useTheme()

  const applyUser = useCallback(
    (nextUser) => {
      setUser(nextUser)
      if (nextUser?.theme === 'dark' || nextUser?.theme === 'light') {
        setTheme(nextUser.theme)
      }
    },
    [setTheme]
  )

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me')
      applyUser(data.data)
      return data.data
    } catch {
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [applyUser])

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  const login = async (credentials) => {
    await ensureCsrfCookie()
    const { data } = await api.post('/auth/login', credentials)
    applyUser(data.data)
    return data.data
  }

  const register = async (payload) => {
    await ensureCsrfCookie()
    const { data } = await api.post('/auth/register', payload)
    applyUser(data.data)
    return data.data
  }

  const logout = async () => {
    try {
      await ensureCsrfCookie()
      await api.post('/auth/logout')
    } finally {
      setUser(null)
    }
  }

  return (
    <AuthContext.Provider value={{ user, setUser: applyUser, loading, refreshUser, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

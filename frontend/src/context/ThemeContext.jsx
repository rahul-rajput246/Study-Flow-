import { createContext, useCallback, useContext, useEffect, useState } from 'react'

const ThemeContext = createContext(null)

function applyDomTheme(next) {
  document.documentElement.setAttribute('data-theme', next)
  document.documentElement.setAttribute('data-bs-theme', next)
  document.body?.setAttribute('data-theme', next)
  document.body?.setAttribute('data-bs-theme', next)
  document.documentElement.style.colorScheme = next
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    const saved = localStorage.getItem('sf_theme')
    return saved === 'dark' || saved === 'light' ? saved : 'light'
  })

  useEffect(() => {
    applyDomTheme(theme)
    localStorage.setItem('sf_theme', theme)
  }, [theme])

  const setTheme = useCallback((next) => {
    if (next === 'light' || next === 'dark') {
      applyDomTheme(next)
      localStorage.setItem('sf_theme', next)
      setThemeState(next)
    }
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark'
      applyDomTheme(next)
      localStorage.setItem('sf_theme', next)
      return next
    })
  }, [])

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider')
  return ctx
}

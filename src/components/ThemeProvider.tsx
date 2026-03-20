'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'

type Theme = 'light' | 'dark'

interface ThemeContextType {
  theme: Theme
  toggleTheme: () => void
  setTheme: (theme: Theme) => void
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'dark',
  toggleTheme: () => {},
  setTheme: () => {},
})

export function useTheme() {
  return useContext(ThemeContext)
}

function ThemeProviderInner({ children }: { children: React.ReactNode }) {
  const searchParams = useSearchParams()
  const urlTheme = searchParams?.get('theme') as Theme | null
  const [theme, setThemeState] = useState<Theme>('dark')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)

    // Priority: URL param > localStorage > prefers-color-scheme
    if (urlTheme === 'dark' || urlTheme === 'light') {
      setThemeState(urlTheme)
      return
    }

    const stored = localStorage.getItem('dao-viewer-theme') as Theme | null
    if (stored === 'dark' || stored === 'light') {
      setThemeState(stored)
    } else if (window.matchMedia('(prefers-color-scheme: light)').matches) {
      setThemeState('light')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // React to URL param changes (e.g. navigating to ?theme=light)
  useEffect(() => {
    if (!mounted) return
    if (urlTheme === 'dark' || urlTheme === 'light') {
      setThemeState(urlTheme)
    }
  }, [urlTheme, mounted])

  useEffect(() => {
    if (!mounted) return
    const root = document.documentElement
    root.classList.remove('light', 'dark')
    root.classList.add(theme)
    // Only persist to localStorage when NOT overridden by URL param
    if (!urlTheme) {
      localStorage.setItem('dao-viewer-theme', theme)
    }
  }, [theme, mounted, urlTheme])

  const setTheme = (nextTheme: Theme) => {
    setThemeState(nextTheme)
  }

  const toggleTheme = () => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // ThemeProviderInner uses useSearchParams which requires Suspense boundary
  return (
    <ThemeProviderInner>
      {children}
    </ThemeProviderInner>
  )
}

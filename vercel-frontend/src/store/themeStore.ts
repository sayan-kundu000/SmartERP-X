import { create } from 'zustand'

type Theme = 'light' | 'dark' | 'neon'

interface ThemeState {
  theme: Theme
  setTheme: (theme: Theme) => void
}

export const useThemeStore = create<ThemeState>((set) => {
  // Load default theme from localStorage or default to light
  const initialTheme = (localStorage.getItem('smarterp-theme') as Theme) || 'light'
  
  // Apply class to html tag immediately on initialization
  const root = window.document.documentElement
  root.classList.remove('theme-light', 'theme-dark', 'theme-neon')
  root.classList.add(`theme-${initialTheme}`)

  return {
    theme: initialTheme,
    setTheme: (theme) => {
      const root = window.document.documentElement
      root.classList.remove('theme-light', 'theme-dark', 'theme-neon')
      root.classList.add(`theme-${theme}`)
      localStorage.setItem('smarterp-theme', theme)
      set({ theme })
    }
  }
})

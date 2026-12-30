import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  CARD_STYLE_STORAGE_KEY,
  DARK_THEME_COLOR,
  LIGHT_THEME_COLOR,
  THEME_STORAGE_KEY,
  getSystemPrefersDark,
  parseCardStyle,
  parseThemePreference,
  readStoredValue,
  resolveTheme,
  writeStoredValue,
  type CardStyle,
  type ThemePreference,
} from './appearance'
import { AppearanceContext, type AppearanceContextValue } from './AppearanceContext'

interface AppearanceProviderProps {
  children: ReactNode
}

/** Preferencias locales de apariencia: tema claro/oscuro/sistema y estilo de cartas. */
export function AppearanceProvider({ children }: AppearanceProviderProps) {
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>(() =>
    parseThemePreference(readStoredValue(THEME_STORAGE_KEY)),
  )
  const [cardStyle, setCardStyleState] = useState<CardStyle>(() =>
    parseCardStyle(readStoredValue(CARD_STYLE_STORAGE_KEY)),
  )
  const [systemPrefersDark, setSystemPrefersDark] = useState(getSystemPrefersDark)

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (event: MediaQueryListEvent) => setSystemPrefersDark(event.matches)
    query.addEventListener('change', handleChange)
    return () => query.removeEventListener('change', handleChange)
  }, [])

  const resolvedTheme = resolveTheme(themePreference, systemPrefersDark)

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', resolvedTheme === 'dark')
    root.style.colorScheme = resolvedTheme
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (meta) {
      meta.content = resolvedTheme === 'dark' ? DARK_THEME_COLOR : LIGHT_THEME_COLOR
    }
  }, [resolvedTheme])

  const setThemePreference = useCallback((next: ThemePreference) => {
    setThemePreferenceState(next)
    writeStoredValue(THEME_STORAGE_KEY, next)
  }, [])

  const setCardStyle = useCallback((next: CardStyle) => {
    setCardStyleState(next)
    writeStoredValue(CARD_STYLE_STORAGE_KEY, next)
  }, [])

  const value = useMemo<AppearanceContextValue>(
    () => ({
      themePreference,
      resolvedTheme,
      cardStyle,
      setThemePreference,
      setCardStyle,
    }),
    [themePreference, resolvedTheme, cardStyle, setThemePreference, setCardStyle],
  )

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>
}

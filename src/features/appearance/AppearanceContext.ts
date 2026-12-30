import { createContext } from 'react'
import type { CardStyle, ResolvedTheme, ThemePreference } from './appearance'

export interface AppearanceContextValue {
  themePreference: ThemePreference
  resolvedTheme: ResolvedTheme
  cardStyle: CardStyle
  setThemePreference: (theme: ThemePreference) => void
  setCardStyle: (style: CardStyle) => void
}

export const AppearanceContext = createContext<AppearanceContextValue | null>(null)

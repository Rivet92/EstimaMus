export const THEME_STORAGE_KEY = 'estimamus.theme'
export const CARD_STYLE_STORAGE_KEY = 'estimamus.cardStyle'

export const LIGHT_THEME_COLOR = '#f3e4c4'
export const DARK_THEME_COLOR = '#0c141d'

export const THEME_PREFERENCES = ['light', 'dark', 'system'] as const
export type ThemePreference = (typeof THEME_PREFERENCES)[number]

export type ResolvedTheme = 'light' | 'dark'

export const CARD_STYLES = ['illustrated', 'simple'] as const
export type CardStyle = (typeof CARD_STYLES)[number]

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === 'string' && (THEME_PREFERENCES as readonly string[]).includes(value)
}

export function isCardStyle(value: unknown): value is CardStyle {
  return typeof value === 'string' && (CARD_STYLES as readonly string[]).includes(value)
}

export function parseThemePreference(value: unknown): ThemePreference {
  return isThemePreference(value) ? value : 'light'
}

export function parseCardStyle(value: unknown): CardStyle {
  return isCardStyle(value) ? value : 'illustrated'
}

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (preference === 'system') return systemPrefersDark ? 'dark' : 'light'
  return preference
}

export function readStoredValue(key: string): string | null {
  try {
    if (typeof localStorage === 'undefined') return null
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeStoredValue(key: string, value: string): void {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(key, value)
  } catch {
    // Si el navegador bloquea el almacenamiento, la preferencia dura la sesión.
  }
}

export function readThemePreference(): ThemePreference {
  return parseThemePreference(readStoredValue(THEME_STORAGE_KEY))
}

export function readCardStyle(): CardStyle {
  return parseCardStyle(readStoredValue(CARD_STYLE_STORAGE_KEY))
}

export function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

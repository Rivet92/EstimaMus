import { useContext } from 'react'
import { AppearanceContext, type AppearanceContextValue } from './AppearanceContext'

/** Acceso a las preferencias de apariencia. Debe usarse dentro de `<AppearanceProvider>`. */
export function useAppearance(): AppearanceContextValue {
  const context = useContext(AppearanceContext)
  if (!context) {
    throw new Error('useAppearance debe usarse dentro de <AppearanceProvider>.')
  }
  return context
}

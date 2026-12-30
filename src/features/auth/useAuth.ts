import { useContext } from 'react'
import { AuthContext, type AuthContextValue } from './AuthContext'

/** Acceso al contexto de autenticación. Debe usarse dentro de `<AuthProvider>`. */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth debe usarse dentro de <AuthProvider>.')
  }
  return context
}

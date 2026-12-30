import { Navigate, Outlet, useLocation } from 'react-router'
import { LoadingScreen } from '@/components/LoadingScreen'
import { useAuth } from './useAuth'

/** Protege las rutas privadas: espera a la sesión y redirige a `/login` si no la hay. */
export function ProtectedRoute() {
  const { isLoading, isAuthenticated } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <LoadingScreen message="Comprobando tu sesión…" />
  }

  if (!isAuthenticated) {
    const next = `${location.pathname}${location.search}`
    return <Navigate replace to={`/login?next=${encodeURIComponent(next)}`} />
  }

  return <Outlet />
}

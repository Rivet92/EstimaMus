import { LoadingScreen } from '@/components/LoadingScreen'
import { useAuth } from '@/features/auth/useAuth'
import { RoomsDashboard } from '@/features/rooms/RoomsDashboard'
import { LandingPage } from './LandingPage'

/** Portada: landing pública sin sesión y panel «Mis salas» con sesión. */
export function HomePage() {
  const { isLoading, isAuthenticated } = useAuth()

  if (isLoading) {
    return <LoadingScreen message="Preparando la mesa…" />
  }

  return isAuthenticated ? <RoomsDashboard /> : <LandingPage />
}

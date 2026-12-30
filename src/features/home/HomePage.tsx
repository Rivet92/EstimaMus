import { lazy, Suspense } from 'react'
import { LoadingScreen } from '@/components/LoadingScreen'
import { useAuth } from '@/features/auth/useAuth'
import { LandingPage } from './LandingPage'

const RoomsDashboard = lazy(() =>
  import('@/features/rooms/RoomsDashboard').then((module) => ({
    default: module.RoomsDashboard,
  })),
)

/** Portada: landing pública sin sesión y panel «Mis salas» con sesión. */
export function HomePage() {
  const { isLoading, isAuthenticated } = useAuth()

  if (isLoading) {
    return <LoadingScreen message="Preparando la mesa…" />
  }

  if (!isAuthenticated) {
    return <LandingPage />
  }

  return (
    <Suspense fallback={<LoadingScreen message="Cargando tus salas…" />}>
      <RoomsDashboard />
    </Suspense>
  )
}

import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { LoadingScreen } from '@/components/LoadingScreen'
import { OfflineBanner } from '@/components/OfflineBanner'
import { ProtectedRoute } from '@/features/auth/ProtectedRoute'
import { CloudflareAnalytics } from '@/features/analytics/CloudflareAnalytics'
import { TermsGate } from '@/features/legal/TermsGate'

const AuthCallbackPage = lazy(() =>
  import('@/features/auth/AuthCallbackPage').then((module) => ({
    default: module.AuthCallbackPage,
  })),
)
const LoginPage = lazy(() =>
  import('@/features/auth/LoginPage').then((module) => ({ default: module.LoginPage })),
)
const HomePage = lazy(() =>
  import('@/features/home/HomePage').then((module) => ({ default: module.HomePage })),
)
const RoomPage = lazy(() =>
  import('@/features/room/RoomPage').then((module) => ({ default: module.RoomPage })),
)
const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })),
)
const LegalNoticePage = lazy(() =>
  import('@/features/legal/LegalNoticePage').then((module) => ({
    default: module.LegalNoticePage,
  })),
)
const PrivacyPolicyPage = lazy(() =>
  import('@/features/legal/PrivacyPolicyPage').then((module) => ({
    default: module.PrivacyPolicyPage,
  })),
)
const CookiePolicyPage = lazy(() =>
  import('@/features/legal/CookiePolicyPage').then((module) => ({
    default: module.CookiePolicyPage,
  })),
)
const TermsPage = lazy(() =>
  import('@/features/legal/TermsPage').then((module) => ({ default: module.TermsPage })),
)

export default function App() {
  return (
    <>
      <CloudflareAnalytics />
      <OfflineBanner />
      <Suspense fallback={<LoadingScreen message="Cargando…" />}>
        <Routes>
          <Route
            path="/"
            element={
              <TermsGate>
                <HomePage />
              </TermsGate>
            }
          />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/aviso-legal" element={<LegalNoticePage />} />
          <Route path="/privacidad" element={<PrivacyPolicyPage />} />
          <Route path="/cookies" element={<CookiePolicyPage />} />
          <Route path="/terminos" element={<TermsPage />} />
          <Route element={<ProtectedRoute />}>
            <Route
              path="/sala/:code"
              element={
                <TermsGate>
                  <RoomPage />
                </TermsGate>
              }
            />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </>
  )
}

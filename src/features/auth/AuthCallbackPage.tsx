import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { AlertTriangle, ArrowLeft, LogIn } from 'lucide-react'
import { Brand } from '@/components/Brand'
import { LoadingScreen } from '@/components/LoadingScreen'
import { Button } from '@/components/ui/button'
import { AppearanceMenu } from '@/features/appearance/AppearanceMenu'
import { consumeAuthDestination, peekAuthDestination } from '@/lib/authRedirect'
import { usePageMeta } from '@/lib/usePageMeta'
import { supabase } from '@/lib/supabase'
import { useAuth } from './useAuth'

const CANCELLED_MESSAGE =
  'Has cancelado el inicio de sesión o no has concedido los permisos necesarios.'
const GENERIC_OAUTH_ERROR =
  'No se pudo completar el inicio de sesión con el proveedor. Inténtalo de nuevo.'
const GENERIC_EXCHANGE_ERROR = 'No se pudo completar el inicio de sesión. Inténtalo de nuevo.'
const MISSING_CODE_MESSAGE = 'La respuesta de autenticación no incluye un código válido.'

/** Callback del flujo OAuth PKCE: canjea el código una sola vez y vuelve al destino recordado. */
export function AuthCallbackPage() {
  usePageMeta({ title: 'Iniciando sesión… · EstimaMus', noindex: true })
  const { isLoading, isAuthenticated } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [exchangeError, setExchangeError] = useState<string | null>(null)
  const exchangeStartedRef = useRef(false)
  const hasNavigatedRef = useRef(false)

  const { code, oauthError } = useMemo(() => {
    const query = new URLSearchParams(location.search)
    const hashSource = location.hash.startsWith('#') ? location.hash.slice(1) : location.hash
    const hash = new URLSearchParams(hashSource)
    const readParam = (key: string) => query.get(key) || hash.get(key) || null

    return {
      code: readParam('code'),
      oauthError: readParam('error'),
    }
  }, [location.search, location.hash])

  const navigateToDestination = useCallback(() => {
    if (hasNavigatedRef.current) return
    hasNavigatedRef.current = true
    navigate(consumeAuthDestination(), { replace: true })
  }, [navigate])

  const urlErrorMessage = oauthError
    ? oauthError === 'access_denied'
      ? CANCELLED_MESSAGE
      : GENERIC_OAUTH_ERROR
    : !code
      ? MISSING_CODE_MESSAGE
      : null
  const errorMessage = exchangeError ?? urlErrorMessage

  // Con sesión ya activa al terminar la carga, navegamos sin llamar a exchangeCodeForSession.
  useEffect(() => {
    if (isLoading || !isAuthenticated) return
    navigateToDestination()
  }, [isLoading, isAuthenticated, navigateToDestination])

  // Canjea el código PKCE una sola vez, aunque StrictMode ejecute el efecto dos veces.
  useEffect(() => {
    if (isLoading || isAuthenticated) return
    if (urlErrorMessage !== null || !code) return
    if (exchangeStartedRef.current) return
    exchangeStartedRef.current = true

    void supabase.auth
      .exchangeCodeForSession(code)
      .then(({ error }) => {
        if (error) {
          setExchangeError(GENERIC_EXCHANGE_ERROR)
          return
        }
        navigateToDestination()
      })
      .catch(() => {
        setExchangeError(GENERIC_EXCHANGE_ERROR)
      })
  }, [isLoading, isAuthenticated, urlErrorMessage, code, navigateToDestination])

  if (isLoading) {
    return <LoadingScreen message="Completando el inicio de sesión…" />
  }

  if (isAuthenticated || errorMessage === null) {
    return <LoadingScreen message="Completando el inicio de sesión…" />
  }

  const retryPath = `/login?next=${encodeURIComponent(peekAuthDestination())}`

  return (
    <main className="relative flex min-h-screen w-full flex-col items-center justify-center gap-6 overflow-x-hidden px-4 py-10">
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
        <AppearanceMenu />
      </div>
      <Link to="/" className="rounded-md focus-ring" aria-label="Volver a la portada de EstimaMus">
        <Brand size="lg" />
      </Link>

      <section className="w-full max-w-md rounded-2xl border-2 border-gold/70 bg-parchment-light/95 p-6 text-center shadow-[0_24px_50px_-30px_rgb(0_0_0/0.45)] sm:p-8">
        <span
          aria-hidden="true"
          className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive ring-1 ring-destructive/25"
        >
          <AlertTriangle className="size-5" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-semibold text-ink">
          No se pudo iniciar sesión
        </h1>
        <p
          role="alert"
          className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {errorMessage}
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <Button asChild size="lg" className="h-11 w-full justify-center text-base">
            <Link to={retryPath}>
              <LogIn aria-hidden="true" />
              Volver a iniciar sesión
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="h-11 w-full justify-center bg-card text-base"
          >
            <Link to="/">
              <ArrowLeft aria-hidden="true" />
              Ir al inicio
            </Link>
          </Button>
        </div>
      </section>
    </main>
  )
}

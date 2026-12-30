import { useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { ArrowLeft, Loader2, ShieldCheck } from 'lucide-react'
import { Brand } from '@/components/Brand'
import { LoadingScreen } from '@/components/LoadingScreen'
import { Button } from '@/components/ui/button'
import { AppearanceMenu } from '@/features/appearance/AppearanceMenu'
import { rememberAuthDestination, sanitizeNextPath } from '@/lib/authRedirect'
import { usePageMeta } from '@/lib/usePageMeta'
import { supabase } from '@/lib/supabase'
import { GitHubIcon, GoogleIcon } from './OAuthIcons'
import { useAuth } from './useAuth'

type OAuthProvider = 'google' | 'github'

const PROVIDER_LABELS: Record<OAuthProvider, string> = {
  google: 'Google',
  github: 'GitHub',
}

/** Página de acceso: solo proveedores sociales (Google y GitHub). */
export function LoginPage() {
  usePageMeta({
    title: 'Iniciar sesión · EstimaMus',
    description: 'Accede a EstimaMus con Google o GitHub.',
    noindex: true,
  })
  const { session, isLoading } = useAuth()
  const [searchParams] = useSearchParams()
  const [pendingProvider, setPendingProvider] = useState<OAuthProvider | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const destination = sanitizeNextPath(searchParams.get('next'))

  if (isLoading) {
    return <LoadingScreen message="Comprobando tu sesión…" />
  }

  if (session) {
    return <Navigate replace to={destination} />
  }

  async function handleOAuth(provider: OAuthProvider) {
    if (pendingProvider) return

    setErrorMessage(null)
    setPendingProvider(provider)
    rememberAuthDestination(destination)

    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      })

      if (error || !data.url) {
        setPendingProvider(null)
        setErrorMessage(
          `No se pudo iniciar sesión con ${PROVIDER_LABELS[provider]}. Inténtalo de nuevo.`,
        )
      }
    } catch {
      setPendingProvider(null)
      setErrorMessage(
        `No se pudo iniciar sesión con ${PROVIDER_LABELS[provider]}. Inténtalo de nuevo.`,
      )
    }
  }

  const isBusy = pendingProvider !== null

  return (
    <main className="relative flex min-h-screen w-full flex-col items-center justify-center gap-6 overflow-x-hidden px-4 py-10">
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
        <AppearanceMenu />
      </div>
      <Link to="/" className="rounded-md focus-ring" aria-label="Volver a la portada de EstimaMus">
        <Brand size="lg" />
      </Link>

      <section className="w-full max-w-md rounded-2xl border-2 border-gold/70 bg-parchment-light/95 p-6 shadow-[0_24px_50px_-30px_rgb(0_0_0/0.45)] sm:p-8">
        <div className="flex flex-col gap-2 text-center">
          <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
            Entra en tu mesa
          </h1>
          <p className="text-sm text-ink-soft">
            Inicia sesión para crear tus salas, unirte con un enlace y estimar con tu equipo.
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <Button
            type="button"
            size="lg"
            className="h-11 w-full justify-center text-base"
            onClick={() => void handleOAuth('google')}
            disabled={isBusy}
            aria-busy={pendingProvider === 'google'}
          >
            {pendingProvider === 'google' ? (
              <Loader2 aria-hidden="true" className="animate-spin" />
            ) : (
              <GoogleIcon />
            )}
            {pendingProvider === 'google' ? 'Conectando con Google…' : 'Entrar con Google'}
          </Button>

          <Button
            type="button"
            size="lg"
            variant="outline"
            className="h-11 w-full justify-center bg-card text-base"
            onClick={() => void handleOAuth('github')}
            disabled={isBusy}
            aria-busy={pendingProvider === 'github'}
          >
            {pendingProvider === 'github' ? (
              <Loader2 aria-hidden="true" className="animate-spin" />
            ) : (
              <GitHubIcon />
            )}
            {pendingProvider === 'github' ? 'Conectando con GitHub…' : 'Entrar con GitHub'}
          </Button>
        </div>

        {errorMessage ? (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {errorMessage}
          </p>
        ) : null}

        <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-ink-soft">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-gold-dark" />
          <span>
            Usamos tu cuenta solo para identificarte y mostrar tu nombre y avatar en las salas.
          </span>
        </p>

        <p className="mt-4 border-t border-gold-dark/15 pt-4 text-center text-xs leading-relaxed text-ink-soft">
          Al entrar, aceptas los{' '}
          <Link
            to="/terminos"
            className="font-medium text-ink underline decoration-gold-dark/60 underline-offset-4 hover:decoration-gold-dark"
          >
            Términos de uso
          </Link>{' '}
          y la{' '}
          <Link
            to="/privacidad"
            className="font-medium text-ink underline decoration-gold-dark/60 underline-offset-4 hover:decoration-gold-dark"
          >
            Política de privacidad
          </Link>
          . Consulta también la{' '}
          <Link
            to="/cookies"
            className="font-medium text-ink underline decoration-gold-dark/60 underline-offset-4 hover:decoration-gold-dark"
          >
            Política de cookies
          </Link>
          .
        </p>
      </section>

      <Link
        to="/"
        className="focus-ring inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-ink-soft underline-offset-4 hover:text-ink hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Volver a la portada
      </Link>
    </main>
  )
}

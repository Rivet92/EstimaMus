import { useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { LoadingScreen } from '@/components/LoadingScreen'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { legalConfig } from '@/config/legal'
import { ACCEPT_TERMS_ERROR, acceptTerms } from '@/features/account/accountApi'
import { useAuth } from '@/features/auth/useAuth'
import { profileKey, useProfile } from '@/features/auth/useProfile'
import { getTermsGateState } from './termsGateState'

const TERMS_LINK_CLASS =
  'font-medium text-ink underline decoration-gold-dark/60 underline-offset-4 hover:decoration-gold-dark'

interface TermsGateProps {
  children: ReactNode
}

/**
 * Bloquea el contenido autenticado hasta que la persona acepta la versión
 * vigente de los términos, que incluyen el requisito de tener al menos 14 años.
 */
export function TermsGate({ children }: TermsGateProps) {
  const { user } = useAuth()
  const { data: profile, isPending, isError, isFetching, refetch } = useProfile(user?.id)
  const queryClient = useQueryClient()
  const [acceptsTerms, setAcceptsTerms] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const state = getTermsGateState({
    hasUser: Boolean(user),
    isProfilePending: isPending,
    isProfileError: isError,
    profileExists: profile !== undefined && profile !== null,
    profileTermsVersion: profile?.terms_version,
    currentTermsVersion: legalConfig.termsVersion,
  })

  if (state === 'render') return <>{children}</>
  if (state === 'loading') return <LoadingScreen message="Comprobando tu cuenta…" />

  const isErrorState = state === 'error'

  async function handleAccept() {
    if (!acceptsTerms || isSubmitting || !user) return
    setIsSubmitting(true)

    try {
      await acceptTerms(legalConfig.termsVersion)
      await queryClient.invalidateQueries({ queryKey: profileKey(user.id) })
    } catch {
      toast.error(ACCEPT_TERMS_ERROR)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AlertDialog open onOpenChange={() => undefined}>
      <AlertDialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isErrorState ? 'No se pudo cargar tu perfil' : 'Antes de continuar'}
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-2">
            {isErrorState ? (
              <span className="block">
                No hemos podido comprobar si has aceptado los términos vigentes. Comprueba tu
                conexión e inténtalo de nuevo.
              </span>
            ) : (
              <>
                <span className="block">
                  Para usar EstimaMus tienes que aceptar los términos vigentes (versión{' '}
                  {legalConfig.termsVersion}), que requieren tener al menos 14 años.
                </span>
                <span className="block">
                  Puedes consultar los{' '}
                  <Link
                    to="/terminos"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={TERMS_LINK_CLASS}
                  >
                    Términos de uso
                  </Link>
                  , la{' '}
                  <Link
                    to="/privacidad"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={TERMS_LINK_CLASS}
                  >
                    Política de privacidad
                  </Link>{' '}
                  y la{' '}
                  <Link
                    to="/cookies"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={TERMS_LINK_CLASS}
                  >
                    Política de cookies
                  </Link>
                  .
                </span>
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {isErrorState ? (
          <AlertDialogFooter>
            <Button
              type="button"
              className="h-9"
              disabled={isFetching}
              aria-busy={isFetching}
              onClick={() => {
                void refetch()
              }}
            >
              {isFetching ? <Loader2 aria-hidden="true" className="animate-spin" /> : null}
              {isFetching ? 'Reintentando…' : 'Reintentar'}
            </Button>
          </AlertDialogFooter>
        ) : (
          <>
            <div className="flex flex-col gap-3 text-sm text-ink">
              <label className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={acceptsTerms}
                  disabled={isSubmitting}
                  onChange={(event) => setAcceptsTerms(event.target.checked)}
                  className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
                />
                <span>
                  Tengo al menos 14 años y he leído y acepto los{' '}
                  <Link
                    to="/terminos"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={TERMS_LINK_CLASS}
                  >
                    Términos de uso
                  </Link>{' '}
                  y la{' '}
                  <Link
                    to="/privacidad"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={TERMS_LINK_CLASS}
                  >
                    Política de privacidad
                  </Link>
                  .
                </span>
              </label>
            </div>

            <AlertDialogFooter>
              <Button
                type="button"
                className="h-9"
                disabled={!acceptsTerms || isSubmitting}
                aria-busy={isSubmitting}
                onClick={() => {
                  void handleAccept()
                }}
              >
                {isSubmitting ? <Loader2 aria-hidden="true" className="animate-spin" /> : null}
                {isSubmitting ? 'Guardando…' : 'Aceptar y continuar'}
              </Button>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}

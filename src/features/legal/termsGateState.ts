export type TermsGateState = 'render' | 'loading' | 'error' | 'accept'

export interface TermsGateStateParams {
  hasUser: boolean
  isProfilePending: boolean
  isProfileError: boolean
  profileExists: boolean
  profileTermsVersion: string | null | undefined
  currentTermsVersion: string
}

/** Decide si el contenido autenticado puede mostrarse o hay que pedir aceptación. */
export function getTermsGateState({
  hasUser,
  isProfilePending,
  isProfileError,
  profileExists,
  profileTermsVersion,
  currentTermsVersion,
}: TermsGateStateParams): TermsGateState {
  if (!hasUser) return 'render'
  if (isProfilePending) return 'loading'
  if (isProfileError || !profileExists) return 'error'
  if (profileTermsVersion === currentTermsVersion) return 'render'
  return 'accept'
}

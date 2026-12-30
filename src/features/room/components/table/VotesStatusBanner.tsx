import { InlineErrorRetry } from '@/components/InlineErrorRetry'
import type { VotesStatus } from '../../types'

interface VotesStatusBannerProps {
  votesStatus: VotesStatus
  retryVotes: () => void
}

/** Aviso de carga/error de los votos de la ronda. */
export function VotesStatusBanner({ votesStatus, retryVotes }: VotesStatusBannerProps) {
  if (votesStatus === 'loading') {
    return (
      <p role="status" className="text-sm font-medium text-ink-soft">
        Cargando los votos de la ronda…
      </p>
    )
  }

  if (votesStatus === 'error') {
    return (
      <InlineErrorRetry
        variant="banner"
        message="No se pudieron cargar los votos de esta ronda."
        onRetry={retryVotes}
      />
    )
  }

  return null
}

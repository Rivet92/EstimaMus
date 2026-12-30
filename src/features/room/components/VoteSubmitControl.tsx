import { Loader2, Vote } from 'lucide-react'
import { toast } from 'sonner'
import { InlineErrorRetry } from '@/components/InlineErrorRetry'
import { Button } from '@/components/ui/button'
import type { DeckId } from '@/lib/decks'
import { isRpcError, translateRpcError } from '@/lib/rpcErrors'
import type { Item } from '@/lib/types'
import { useCastVote } from '../mutations'
import { useRoomStore } from '../roomStore'
import type { RoundVote, VotesStatus } from '../types'
import { useVoteSelection } from '../useVoteSelection'

export interface VoteSubmitControlProps {
  roomId: string
  activeItem: Item
  deck: DeckId
  votes: RoundVote[]
  votesStatus: VotesStatus
  retryVotes: () => void
  currentUserId: string
}

/** Botón para confirmar el voto, ubicado en la zona principal de la mesa. */
export function VoteSubmitControl({
  roomId,
  activeItem,
  deck,
  votes,
  votesStatus,
  retryVotes,
  currentUserId,
}: VoteSubmitControlProps) {
  const { isVoting, selectedValue, hasOwnVote, canSubmit } = useVoteSelection({
    activeItem,
    deck,
    votes,
    votesStatus,
    currentUserId,
  })
  const clearVoteDraft = useRoomStore((state) => state.clearVoteDraft)
  const castVote = useCastVote(roomId)
  const isPending = castVote.isPending

  if (!isVoting) return null

  function handleSubmit() {
    if (!canSubmit || selectedValue === null) return

    const hadOwnVote = hasOwnVote
    castVote.mutate(
      { itemId: activeItem.id, round: activeItem.round, value: selectedValue, userId: currentUserId },
      {
        onSuccess: () => {
          clearVoteDraft()
          toast.success(hadOwnVote ? 'Voto actualizado.' : 'Voto enviado.')
        },
        onError: (error) => {
          clearVoteDraft()
          if (isRpcError(error, 'INVALID_STATE')) {
            toast.error(
              'La ronda ya se ha cerrado o el elemento ya no está en votación. No se ha guardado tu voto.',
            )
          } else {
            toast.error(translateRpcError(error))
          }
        },
      },
    )
  }

  if (votesStatus === 'loading') {
    return (
      <p role="status" className="px-1 py-2 text-xs font-medium text-ink-soft">
        Cargando tu voto…
      </p>
    )
  }

  if (votesStatus === 'error') {
    return (
      <InlineErrorRetry
        message="No se pudieron cargar los votos de esta ronda."
        onRetry={retryVotes}
      />
    )
  }

  return (
    <Button
      type="button"
      className="h-10 min-w-36 disabled:opacity-100"
      disabled={!canSubmit || isPending}
      aria-busy={isPending}
      onClick={handleSubmit}
    >
      {isPending ? (
        <Loader2 aria-hidden="true" className="animate-spin" />
      ) : (
        <Vote aria-hidden="true" />
      )}
      {isPending ? 'Enviando…' : hasOwnVote ? 'Cambiar voto' : 'Enviar voto'}
    </Button>
  )
}

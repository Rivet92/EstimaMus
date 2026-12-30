import { Eye, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { AppTooltip } from '@/components/AppTooltip'
import { Button } from '@/components/ui/button'
import { translateRpcError } from '@/lib/rpcErrors'
import { useRevealItem } from '../../mutations'
import type { RoundVote, VotesStatus } from '../../types'

interface HostVotingControlsProps {
  roomId: string
  itemId: string
  votes: RoundVote[]
  votesStatus: VotesStatus
}

function HostVotingControls({
  roomId,
  itemId,
  votes,
  votesStatus,
}: HostVotingControlsProps) {
  const revealItem = useRevealItem(roomId)

  let disabledReason: string | null = null
  if (votesStatus === 'loading') {
    disabledReason = 'Cargando votos…'
  } else if (votesStatus === 'error') {
    disabledReason = 'No se pudieron cargar los votos.'
  } else if (votes.length === 0) {
    disabledReason = 'Aún no hay votos en esta ronda.'
  }

  const disabled = disabledReason !== null || revealItem.isPending

  async function handleReveal() {
    if (disabled) return
    try {
      await revealItem.mutateAsync({ itemId })
    } catch (error) {
      toast.error(translateRpcError(error))
    }
  }

  return (
    <AppTooltip content={disabledReason}>
      <Button
        type="button"
        size="lg"
        className="h-10 px-4 disabled:opacity-100"
        disabled={disabled}
        aria-busy={revealItem.isPending}
        aria-label={disabledReason ? `Revelar cartas (${disabledReason})` : 'Revelar cartas'}
        onClick={() => {
          void handleReveal()
        }}
      >
        {revealItem.isPending ? (
          <Loader2 aria-hidden="true" className="animate-spin" />
        ) : (
          <Eye aria-hidden="true" />
        )}
        Revelar cartas
      </Button>
    </AppTooltip>
  )
}

interface VotingAreaProps {
  roomId: string
  itemId: string
  isHost: boolean
  votes: RoundVote[]
  votesStatus: VotesStatus
}

export function VotingArea({ roomId, itemId, isHost, votes, votesStatus }: VotingAreaProps) {
  if (!isHost) {
    return (
      <p className="py-2 text-sm text-ink-soft">
        Cuando todos hayáis votado, el anfitrión podrá revelar las cartas.
      </p>
    )
  }

  return (
    <HostVotingControls
      roomId={roomId}
      itemId={itemId}
      votes={votes}
      votesStatus={votesStatus}
    />
  )
}

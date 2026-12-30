import { InlineErrorRetry } from '@/components/InlineErrorRetry'
import type { DeckId } from '@/lib/decks'
import { translateRpcError } from '@/lib/rpcErrors'
import { useItemRounds } from '../../queries'
import {
  formatHistoryVoteLabel,
  getHistoryVoterName,
  groupVotesByRound,
} from '../../roundHistory'

export interface ItemRoundsHistoryProps {
  roomId: string
  itemId: string
  deck: DeckId
  memberNameById: ReadonlyMap<string, string>
}

/** Historial de votos por ronda de un elemento ya estimado. */
export function ItemRoundsHistory({
  roomId,
  itemId,
  deck,
  memberNameById,
}: ItemRoundsHistoryProps) {
  const roundsQuery = useItemRounds(roomId, itemId, true)

  if (roundsQuery.isPending) {
    return (
      <p role="status" className="text-xs font-medium text-ink-soft">
        Cargando el historial de rondas…
      </p>
    )
  }

  if (roundsQuery.isError) {
    return (
      <InlineErrorRetry
        message={translateRpcError(
          roundsQuery.error,
          'No se pudo cargar el historial de rondas. Inténtalo de nuevo.',
        )}
        onRetry={() => {
          void roundsQuery.refetch()
        }}
        buttonClassName="h-7 px-2 text-xs"
      />
    )
  }

  const groups = groupVotesByRound(roundsQuery.data)

  if (groups.length === 0) {
    return <p className="text-xs text-ink-soft">No hay votos guardados para este elemento.</p>
  }

  return (
    <div className="flex flex-col gap-2 rounded-md bg-parchment-light/70 p-2 ring-1 ring-gold-dark/15">
      {groups.map((group) => (
        <section key={group.round} aria-label={`Ronda ${group.round}`}>
          <h4 className="text-xs font-semibold text-ink">
            Ronda {group.round}{' '}
            <span className="font-normal text-ink-soft">
              · {group.votes.length} {group.votes.length === 1 ? 'voto' : 'votos'}
            </span>
          </h4>
          <ul className="mt-1 flex flex-col gap-0.5">
            {group.votes.map((vote) => (
              <li key={vote.voteId} className="flex items-baseline justify-between gap-2 text-xs">
                <span className="min-w-0 truncate text-ink-soft">
                  {getHistoryVoterName(vote.userId, memberNameById)}
                </span>
                <span className="shrink-0 font-medium text-ink">
                  {formatHistoryVoteLabel(deck, vote.value)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

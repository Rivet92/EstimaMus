import type { DeckVoteValue } from '@/lib/decks'
import type { RoundVote } from './types'

/** Aplica el voto propio de forma optimista: sustituye su fila o la añade. */
export function applyOptimisticVote(
  rows: RoundVote[],
  userId: string,
  value: DeckVoteValue,
): RoundVote[] {
  const ownIndex = rows.findIndex((vote) => vote.userId === userId)
  if (ownIndex >= 0) {
    return rows.map((vote, index) =>
      index === ownIndex
        ? {
            voteId: vote.voteId,
            userId,
            value,
          }
        : vote,
    )
  }
  return [...rows, { voteId: `optimistic-${userId}`, userId, value }]
}

/** Confirmar el voto devuelto por la RPC sustituyendo el optimista o añadiéndolo. */
export function applyConfirmedVote(
  rows: RoundVote[],
  confirmedVote: { voteId: string; userId: string; value: DeckVoteValue },
): RoundVote[] {
  const hasOwnVote = rows.some((vote) => vote.userId === confirmedVote.userId)
  if (!hasOwnVote) return [...rows, confirmedVote]
  return rows.map((vote) => (vote.userId === confirmedVote.userId ? confirmedVote : vote))
}

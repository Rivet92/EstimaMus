import type { DeckVoteValue } from '@/lib/decks'
import type { RoundVote } from './types'

/** Ids de usuarios con voto emitido (ignora los votos anónimos). */
export function getVotedUserIds(votes: readonly RoundVote[]): Set<string> {
  const ids = new Set<string>()
  for (const vote of votes) {
    if (vote.userId !== null) ids.add(vote.userId)
  }
  return ids
}

/** Mapa usuario → valor de los votos revelados con identidad conocida. */
export function getRevealedVotesByUserId(
  votes: readonly RoundVote[],
): Map<string, DeckVoteValue> {
  const byUser = new Map<string, DeckVoteValue>()
  for (const vote of votes) {
    if (vote.userId !== null && vote.value !== null) {
      byUser.set(vote.userId, vote.value)
    }
  }
  return byUser
}

/** Votos anónimos de cuentas eliminadas que deben mostrarse sin identidad. */
export function getAnonymousVotes(votes: readonly RoundVote[]): RoundVote[] {
  return votes.filter((vote) => vote.userId === null)
}

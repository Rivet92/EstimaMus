import { getDeckVoteLabel, type DeckId, type DeckVoteValue } from '@/lib/decks'

export interface ItemRoundVoteRow {
  round: number
  vote_id: string
  user_id: string | null
  value: string
}

export interface RoundHistoryVote {
  voteId: string
  userId: string | null
  value: DeckVoteValue
}

export interface RoundHistoryGroup {
  round: number
  votes: RoundHistoryVote[]
}

interface RoundVote extends RoundHistoryVote {
  round: number
}

/** Normaliza las filas de `get_item_rounds` (tolera `user_id` ausente o no string). */
export function mapItemRoundVoteRows(rows: readonly ItemRoundVoteRow[]): RoundVote[] {
  return rows.map((row) => ({
    round: row.round,
    voteId: row.vote_id,
    userId: typeof row.user_id === 'string' ? row.user_id : null,
    value: row.value,
  }))
}

/** Agrupa los votos por número de ronda en orden ascendente, conservando el orden interno. */
export function groupVotesByRound(rows: readonly RoundVote[]): RoundHistoryGroup[] {
  const groups = new Map<number, RoundHistoryVote[]>()
  for (const row of rows) {
    const bucket = groups.get(row.round)
    const vote: RoundHistoryVote = {
      voteId: row.voteId,
      userId: row.userId,
      value: row.value,
    }
    if (bucket) bucket.push(vote)
    else groups.set(row.round, [vote])
  }
  return [...groups.entries()]
    .sort(([firstRound], [secondRound]) => firstRound - secondRound)
    .map(([round, votes]) => ({ round, votes }))
}

/** Nombre visible de quien votó, con etiqueta para cuentas eliminadas. */
export function getHistoryVoterName(
  userId: string | null,
  memberNameById: ReadonlyMap<string, string>,
): string {
  if (userId === null) return 'Cuenta eliminada'
  return memberNameById.get(userId) ?? 'Miembro'
}

/** Etiqueta legible del valor votado según el mazo de la sala. */
export function formatHistoryVoteLabel(deck: DeckId, value: string): string {
  return getDeckVoteLabel(deck, value)
}

import type { DeckVoteValue } from '@/lib/decks'
import type { RoomRole } from '@/lib/types'

/** Miembro de una sala con los datos públicos de su perfil combinados. */
export interface RoomMember {
  userId: string
  displayName: string
  avatarUrl: string | null
  role: RoomRole
  joinedAt: string
}

/** Estado de carga de los votos de la ronda activa. */
export type VotesStatus = 'loading' | 'error' | 'ready'

/**
 * Voto de una ronda tal y como lo devuelve `get_round_votes`.
 * `value` es `null` cuando el voto es ajeno y el elemento aún no se ha revelado.
 * `userId` es `null` en votos anonimizados de cuentas eliminadas.
 */
export interface RoundVote {
  voteId: string
  userId: string | null
  value: DeckVoteValue | null
}

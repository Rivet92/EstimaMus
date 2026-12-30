import { isRoomEventPayload, isVoteCastPayload, type RoomEventScope } from './roomBroadcast'

export interface RoomEventInvalidation {
  scope: RoomEventScope
  refreshVotes: boolean
}

/**
 * Acepta solo broadcasts `room_event` válidos y de la sala montada.
 * Los avisos del servidor solo llevan roomId y el tipo de cambio; los datos se
 * recargan siempre bajo RLS.
 */
export function getRoomEventInvalidation(
  payload: unknown,
  roomId: string,
): RoomEventInvalidation | null {
  if (!isRoomEventPayload(payload) || payload.roomId !== roomId) return null
  return { scope: payload.scope, refreshVotes: payload.refreshVotes }
}

/** Acepta un broadcast `vote_cast` solo si es válido y pertenece a la sala montada. */
export function shouldInvalidateVotesForBroadcast(payload: unknown, roomId: string): boolean {
  return isVoteCastPayload(payload) && payload.roomId === roomId
}

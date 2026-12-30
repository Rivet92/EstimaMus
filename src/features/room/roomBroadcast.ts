/** Payload del broadcast que avisa de un voto emitido en la sala. */
export interface VoteCastPayload {
  roomId: string
  itemId: string
  round: number
  userId: string
}

export type RoomEventScope = 'room' | 'room_deleted' | 'members' | 'items'

/** Payload de los avisos de cambio de sala/miembros/elementos (sin datos de fila). */
export interface RoomEventPayload {
  roomId: string
  scope: RoomEventScope
  refreshVotes: boolean
}

const ROOM_EVENT_SCOPES: readonly RoomEventScope[] = ['room', 'room_deleted', 'members', 'items']

/** Valida de forma defensiva el payload de un broadcast `vote_cast`. */
export function isVoteCastPayload(value: unknown): value is VoteCastPayload {
  if (typeof value !== 'object' || value === null) return false
  const payload = value as Record<string, unknown>
  return (
    typeof payload.roomId === 'string' &&
    payload.roomId.length > 0 &&
    typeof payload.itemId === 'string' &&
    payload.itemId.length > 0 &&
    typeof payload.round === 'number' &&
    Number.isInteger(payload.round) &&
    payload.round > 0 &&
    typeof payload.userId === 'string' &&
    payload.userId.length > 0
  )
}

/** Valida de forma defensiva el payload de un broadcast `room_event`. */
export function isRoomEventPayload(value: unknown): value is RoomEventPayload {
  if (typeof value !== 'object' || value === null) return false
  const payload = value as Record<string, unknown>
  return (
    typeof payload.roomId === 'string' &&
    payload.roomId.length > 0 &&
    typeof payload.scope === 'string' &&
    (ROOM_EVENT_SCOPES as readonly string[]).includes(payload.scope) &&
    typeof payload.refreshVotes === 'boolean'
  )
}

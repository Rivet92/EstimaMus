import type { QueryClient } from '@tanstack/react-query'
import { invalidateMyRooms } from '@/features/rooms/roomKeys'

export { invalidateMyRooms }

/** Claves de TanStack Query para los datos de una sala. */
export const roomKeys = {
  all: ['room'] as const,
  detail: (roomId: string) => ['room', roomId] as const,
  members: (roomId: string) => ['room', roomId, 'members'] as const,
  items: (roomId: string) => ['room', roomId, 'items'] as const,
  votes: (roomId: string, itemId: string, round: number) =>
    ['room', roomId, 'votes', itemId, round] as const,
  votesAll: (roomId: string) => ['room', roomId, 'votes'] as const,
  itemRounds: (roomId: string, itemId: string) =>
    ['room', roomId, 'item-rounds', itemId] as const,
  joinAll: ['join-room'] as const,
  join: (normalizedCode: string, userId: string | undefined) =>
    ['join-room', normalizedCode, userId] as const,
}

/** Invalida toda la sala (fila, miembros, elementos y votos). */
export function invalidateRoom(queryClient: QueryClient, roomId: string): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: roomKeys.detail(roomId) })
}

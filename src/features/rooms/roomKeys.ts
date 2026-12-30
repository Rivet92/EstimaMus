import type { QueryClient } from '@tanstack/react-query'

const MY_ROOMS_PREFIX = 'my-rooms'

/** Claves de TanStack Query para el listado «Mis salas». */
export function myRoomsKey(userId: string | undefined) {
  return [MY_ROOMS_PREFIX, userId] as const
}

/** Invalida el listado «Mis salas» para refrescar contadores y actividad. */
export function invalidateMyRooms(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: [MY_ROOMS_PREFIX] })
}

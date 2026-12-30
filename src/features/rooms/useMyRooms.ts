import { useQuery } from '@tanstack/react-query'
import { fetchMyRooms, type MyRoomSummary } from './myRooms'
import { myRoomsKey } from './roomKeys'

/** Salas del usuario autenticado, ordenadas por última actividad. */
export function useMyRooms(userId: string | undefined) {
  return useQuery<MyRoomSummary[]>({
    queryKey: myRoomsKey(userId),
    enabled: Boolean(userId),
    queryFn: async () => {
      if (!userId) return []
      return fetchMyRooms()
    },
  })
}

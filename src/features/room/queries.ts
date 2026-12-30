import { useQuery } from '@tanstack/react-query'
import { normalizeRoomCode } from '@/lib/roomCode'
import { supabase } from '@/lib/supabase'
import type { Item, Room } from '@/lib/types'
import { roomKeys } from './roomKeys'
import { mapRoomItems, mapRoomMembers } from './roomMappers'
import {
  mapItemRoundVoteRows,
  type ItemRoundVoteRow,
  type RoundHistoryVote,
} from './roundHistory'
import type { RoomMember, RoundVote } from './types'

/**
 * Une a la persona autenticada a la sala indicada por código (idempotente en el servidor).
 * No reintenta `ROOM_NOT_FOUND` ni repite la unión al recuperar el foco.
 */
export function useJoinRoom(code: string | null | undefined, userId: string | undefined) {
  const normalizedCode = normalizeRoomCode(code ?? '')

  return useQuery<Room>({
    queryKey: roomKeys.join(normalizedCode, userId),
    enabled: Boolean(normalizedCode && userId),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: Number.POSITIVE_INFINITY,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('join_room', { p_code: normalizedCode })
      if (error) throw error
      if (!data) throw new Error('ROOM_NOT_FOUND')
      return data
    },
  })
}

/** Fila actual de una sala por su id. Lanza `ROOM_NOT_FOUND` si no existe o no es visible. */
export function useRoom(roomId: string | undefined) {
  return useQuery<Room>({
    queryKey: roomKeys.detail(roomId ?? ''),
    enabled: Boolean(roomId),
    queryFn: async () => {
      if (!roomId) throw new Error('ROOM_NOT_FOUND')
      const { data, error } = await supabase
        .from('rooms')
        .select('*')
        .eq('id', roomId)
        .maybeSingle()

      if (error) throw error
      if (!data) throw new Error('ROOM_NOT_FOUND')
      return data
    },
  })
}

/** Miembros de la sala con su perfil público (anfitrión primero y luego por nombre). */
export function useRoomMembers(roomId: string | undefined) {
  return useQuery<RoomMember[]>({
    queryKey: roomKeys.members(roomId ?? ''),
    enabled: Boolean(roomId),
    queryFn: async () => {
      if (!roomId) return []

      const { data, error } = await supabase
        .from('room_members')
        .select('user_id, role, joined_at, profiles(display_name, avatar_url)')
        .eq('room_id', roomId)
        .order('joined_at', { ascending: true })

      if (error) throw error
      if (!data || data.length === 0) return []

      return mapRoomMembers(data)
    },
  })
}

/** Elementos de la sala en orden de creación. */
export function useRoomItems(roomId: string | undefined) {
  return useQuery<Item[]>({
    queryKey: roomKeys.items(roomId ?? ''),
    enabled: Boolean(roomId),
    queryFn: async () => {
      if (!roomId) return []

      const { data, error } = await supabase
        .from('items')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true })

      if (error) throw error

      return mapRoomItems(data ?? [])
    },
  })
}

/**
 * Votos de la ronda activa con los valores enmascarados por el servidor:
 * durante `voting` solo el voto propio trae `value`; tras revelar, todos.
 */
export const VOTE_POLL_INTERVAL_MS = 10_000

export function useActiveVotes(
  roomId: string | undefined,
  itemId: string | null | undefined,
  round: number | null | undefined,
  isVoting = false,
) {
  const enabled = Boolean(roomId && itemId && round && round > 0)

  return useQuery<RoundVote[]>({
    queryKey: roomKeys.votes(roomId ?? '', itemId ?? '', round ?? 0),
    enabled,
    refetchInterval: isVoting ? VOTE_POLL_INTERVAL_MS : false,
    refetchIntervalInBackground: false,
    queryFn: async () => {
      if (!roomId || !itemId || !round || round <= 0) return []

      const { data, error } = await supabase.rpc('get_round_votes', {
        p_item_id: itemId,
        p_round: round,
      })

      if (error) throw error
      return (data ?? []).map((row) => ({
        voteId: row.vote_id,
        userId: row.user_id,
        value: row.value,
      }))
    },
  })
}

/**
 * Historial de votos por ronda de un elemento estimado (`get_item_rounds`).
 * Solo se habilita cuando el consumidor lo necesita (elemento desplegado).
 */
export function useItemRounds(roomId: string | undefined, itemId: string, enabled = true) {
  return useQuery<Array<RoundHistoryVote & { round: number }>>({
    queryKey: roomKeys.itemRounds(roomId ?? '', itemId),
    enabled: Boolean(roomId && itemId && enabled),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_item_rounds', { p_item_id: itemId })
      if (error) throw error
      return mapItemRoundVoteRows((data ?? []) as ItemRoundVoteRow[])
    },
  })
}

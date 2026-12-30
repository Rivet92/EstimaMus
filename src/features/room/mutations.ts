import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import type { DeckVoteValue } from '@/lib/decks'
import type { Item, Room } from '@/lib/types'
import { expectRpcData } from '@/lib/rpc'
import { supabase } from '@/lib/supabase'
import { invalidateMyRooms, invalidateRoom, roomKeys } from './roomKeys'
import type { RoundVote } from './types'
import {
  getActiveItemIdAfterTransition,
  replaceRoomItem,
  toRoomItem,
  withActiveItemId,
  type HostTransitionKind,
} from './roomTransitions'
import { applyConfirmedVote, applyOptimisticVote } from './voteCache'

export interface CreateItemVariables {
  title: string
  description: string | null
}

export interface UpdateItemVariables {
  itemId: string
  title: string
  description: string | null
}

export interface AcceptEstimateVariables {
  itemId: string
  value: DeckVoteValue
}

export interface CastVoteVariables {
  itemId: string
  round: number
  value: DeckVoteValue
  userId: string
}

function invalidateAfterItemMutation(queryClient: QueryClient, roomId: string): void {
  void invalidateRoom(queryClient, roomId)
  void invalidateMyRooms(queryClient)
}

function useItemMutationSettled(roomId: string): () => void {
  const queryClient = useQueryClient()
  return () => invalidateAfterItemMutation(queryClient, roomId)
}

/** Crea un elemento pendiente en la sala (RPC `create_item`). */
export function useCreateItem(roomId: string) {
  const onSettled = useItemMutationSettled(roomId)

  return useMutation({
    retry: false,
    mutationFn: ({ title, description }: CreateItemVariables) =>
      expectRpcData(
        supabase.rpc('create_item', {
          p_room_id: roomId,
          p_title: title,
          p_description: description ?? undefined,
        }),
        'INVALID_STATE',
      ),
    onSettled,
  })
}

/** Edita un elemento pendiente (RPC `update_item`). */
export function useUpdateItem(roomId: string) {
  const onSettled = useItemMutationSettled(roomId)

  return useMutation({
    retry: false,
    mutationFn: ({ itemId, title, description }: UpdateItemVariables) =>
      expectRpcData(
        supabase.rpc('update_item', {
          p_item_id: itemId,
          p_title: title,
          p_description: description ?? undefined,
        }),
        'INVALID_STATE',
      ),
    onSettled,
  })
}

/** Borra un elemento pendiente o activo (RPC `delete_item`). */
export function useDeleteItem(roomId: string) {
  const onSettled = useItemMutationSettled(roomId)

  return useMutation({
    retry: false,
    mutationFn: async ({ itemId }: { itemId: string }) => {
      const { error } = await supabase.rpc('delete_item', { p_item_id: itemId })
      if (error) throw error
    },
    onSettled,
  })
}

/**
 * Transiciones del anfitrión con actualización directa de caché usando la fila
 * devuelta por la RPC: el elemento y `rooms.active_item_id` cambian al instante,
 * se invalidan solo los votos y «Mis salas», y ante un error se invalida la sala
 * para converger con la verdad del servidor. Los eventos Realtime siguen
 * refrescando el resto de clientes.
 */
function useHostTransitionCache(roomId: string, kind: HostTransitionKind) {
  const queryClient = useQueryClient()

  return {
    onSuccess: (item: Item) => {
      queryClient.setQueryData<Item[]>(roomKeys.items(roomId), (current) =>
        current ? replaceRoomItem(current, item) : current,
      )
      queryClient.setQueryData<Room>(roomKeys.detail(roomId), (current) =>
        current
          ? withActiveItemId(current, getActiveItemIdAfterTransition(kind, item.id))
          : current,
      )
      void queryClient.invalidateQueries({ queryKey: roomKeys.votesAll(roomId) })
      void invalidateMyRooms(queryClient)
    },
    onError: () => {
      void invalidateRoom(queryClient, roomId)
      void invalidateMyRooms(queryClient)
    },
  }
}

/** Inicia la votación de un elemento pendiente (RPC `start_item`). */
export function useStartItem(roomId: string) {
  const cacheHandlers = useHostTransitionCache(roomId, 'start')

  return useMutation({
    retry: false,
    mutationFn: async ({ itemId }: { itemId: string }) =>
      toRoomItem(await expectRpcData(supabase.rpc('start_item', { p_item_id: itemId }), 'INVALID_STATE')),
    ...cacheHandlers,
  })
}

/** Revela los votos de la ronda actual (RPC `reveal_item`). */
export function useRevealItem(roomId: string) {
  const cacheHandlers = useHostTransitionCache(roomId, 'reveal')

  return useMutation({
    retry: false,
    mutationFn: async ({ itemId }: { itemId: string }) =>
      toRoomItem(await expectRpcData(supabase.rpc('reveal_item', { p_item_id: itemId }), 'INVALID_STATE')),
    ...cacheHandlers,
  })
}

/** Abre una nueva ronda de votación sobre un elemento revelado (RPC `new_round`). */
export function useNewRound(roomId: string) {
  const cacheHandlers = useHostTransitionCache(roomId, 'new_round')

  return useMutation({
    retry: false,
    mutationFn: async ({ itemId }: { itemId: string }) =>
      toRoomItem(await expectRpcData(supabase.rpc('new_round', { p_item_id: itemId }), 'INVALID_STATE')),
    ...cacheHandlers,
  })
}

/** Devuelve el elemento activo a pendientes (RPC `postpone_item`). */
export function usePostponeItem(roomId: string) {
  const cacheHandlers = useHostTransitionCache(roomId, 'postpone')

  return useMutation({
    retry: false,
    mutationFn: async ({ itemId }: { itemId: string }) =>
      toRoomItem(await expectRpcData(supabase.rpc('postpone_item', { p_item_id: itemId }), 'INVALID_STATE')),
    ...cacheHandlers,
  })
}

/** Fija la estimación final de un elemento revelado (RPC `accept_estimate`). */
export function useAcceptEstimate(roomId: string) {
  const cacheHandlers = useHostTransitionCache(roomId, 'accept')

  return useMutation({
    retry: false,
    mutationFn: async ({ itemId, value }: AcceptEstimateVariables) =>
      toRoomItem(
        await expectRpcData(
          supabase.rpc('accept_estimate', { p_item_id: itemId, p_value: value }),
          'INVALID_STATE',
        ),
      ),
    ...cacheHandlers,
  })
}

/**
 * Emite el voto propio de la ronda (RPC `cast_vote`).
 * Es la única mutación optimista: actualiza solo la fila propia en la caché de
 * votos, restaura y refresca la verdad si falla, y confirma con la fila real.
 */
export function useCastVote(roomId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    retry: false,
    mutationFn: ({ itemId, value }: CastVoteVariables) =>
      expectRpcData(
        supabase.rpc('cast_vote', { p_item_id: itemId, p_value: value }),
        'INVALID_VALUE',
      ),
    onMutate: async ({ itemId, round, value, userId }: CastVoteVariables) => {
      const voteKey = roomKeys.votes(roomId, itemId, round)
      await queryClient.cancelQueries({ queryKey: voteKey })
      const previous = queryClient.getQueryData<RoundVote[]>(voteKey)

      queryClient.setQueryData<RoundVote[]>(voteKey, (current) =>
        applyOptimisticVote(current ?? [], userId, value),
      )

      return { previous, voteKey }
    },
    onError: (_error, _variables, context) => {
      if (!context) return
      if (context.previous !== undefined) {
        queryClient.setQueryData(context.voteKey, context.previous)
      }
      void queryClient.invalidateQueries({ queryKey: context.voteKey, exact: true })
      void queryClient.invalidateQueries({ queryKey: roomKeys.detail(roomId), exact: true })
    },
    onSuccess: (createdVote, { itemId, round, userId }: CastVoteVariables) => {
      const voteKey = roomKeys.votes(roomId, itemId, round)
      const current = queryClient.getQueryData<RoundVote[]>(voteKey)
      if (current === undefined) return

      queryClient.setQueryData<RoundVote[]>(
        voteKey,
        applyConfirmedVote(current, {
          voteId: createdVote.id,
          userId,
          value: createdVote.value,
        }),
      )
    },
  })
}

function cleanupRoomQueries(queryClient: QueryClient, roomId: string): void {
  queryClient.removeQueries({ queryKey: roomKeys.detail(roomId) })
  queryClient.removeQueries({ queryKey: roomKeys.joinAll })
  void invalidateMyRooms(queryClient)
}

/** Sale de una sala como miembro no anfitrión (RPC `leave_room`). */
export function useLeaveRoom(roomId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    retry: false,
    mutationFn: async () => {
      const { error } = await supabase.rpc('leave_room', { p_room_id: roomId })
      if (error) throw error
    },
    onSuccess: () => cleanupRoomQueries(queryClient, roomId),
  })
}

/** Elimina la sala completa como anfitrión (RPC `delete_room`). */
export function useDeleteRoom(roomId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    retry: false,
    mutationFn: async () => {
      const { error } = await supabase.rpc('delete_room', { p_room_id: roomId })
      if (error) throw error
    },
    onSuccess: () => cleanupRoomQueries(queryClient, roomId),
  })
}

/** Expulsa a un miembro de la sala como anfitrión (RPC `remove_member`). */
export function useRemoveMember(roomId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    retry: false,
    mutationFn: async ({ userId }: { userId: string }) => {
      const { error } = await supabase.rpc('remove_member', {
        p_room_id: roomId,
        p_user_id: userId,
      })
      if (error) throw error
    },
    onSettled: () => {
      void invalidateRoom(queryClient, roomId)
    },
  })
}

/** Transfiere el rol de anfitrión a otro miembro (RPC `transfer_host`). */
export function useTransferHost(roomId: string) {
  const onSettled = useItemMutationSettled(roomId)

  return useMutation({
    retry: false,
    mutationFn: async ({ newHostId }: { newHostId: string }) => {
      const { error } = await supabase.rpc('transfer_host', {
        p_room_id: roomId,
        p_new_host_id: newHostId,
      })
      if (error) throw error
    },
    onSettled,
  })
}

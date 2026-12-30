import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { REALTIME_SUBSCRIBE_STATES } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import {
  getRoomEventInvalidation,
  shouldInvalidateVotesForBroadcast,
} from './roomRealtimePolicy'
import { invalidateRoom, roomKeys } from './roomKeys'
import { extractOnlineUserIds } from './roomPresence'
import { useRoomStore } from './roomStore'

export interface RoomRealtimeOptions {
  roomId: string
  userId: string
}

const INVALIDATION_DEBOUNCE_MS = 80

/**
 * Único canal de Realtime y presencia de la sala (`room:<roomId>`).
 * Un solo canal por sala, con limpieza completa en unmount y protección ante StrictMode.
 */
export function useRoomRealtime({ roomId, userId }: RoomRealtimeOptions): void {
  const queryClient = useQueryClient()
  const setConnectionStatus = useRoomStore((state) => state.setConnectionStatus)
  const setOnlineUserIds = useRoomStore((state) => state.setOnlineUserIds)
  const resetRoomState = useRoomStore((state) => state.resetRoomState)

  useEffect(() => {
    if (!userId) return

    let cancelled = false
    let invalidateTimer: ReturnType<typeof setTimeout> | null = null

    const pendingInvalidations = {
      room: false,
      members: false,
      items: false,
      votes: false,
      wholeRoom: false,
    }

    function flushInvalidations() {
      invalidateTimer = null
      if (cancelled) return

      const snapshot = { ...pendingInvalidations }
      pendingInvalidations.room = false
      pendingInvalidations.members = false
      pendingInvalidations.items = false
      pendingInvalidations.votes = false
      pendingInvalidations.wholeRoom = false

      if (snapshot.wholeRoom) {
        void invalidateRoom(queryClient, roomId)
        return
      }
      if (snapshot.room) {
        void queryClient.invalidateQueries({
          queryKey: roomKeys.detail(roomId),
          exact: true,
        })
      }
      if (snapshot.members) {
        void queryClient.invalidateQueries({ queryKey: roomKeys.members(roomId) })
      }
      if (snapshot.items) {
        void queryClient.invalidateQueries({ queryKey: roomKeys.items(roomId) })
      }
      if (snapshot.votes) {
        void queryClient.invalidateQueries({ queryKey: roomKeys.votesAll(roomId) })
      }
    }

    function scheduleInvalidation(kind: keyof typeof pendingInvalidations) {
      if (cancelled) return
      pendingInvalidations[kind] = true
      if (invalidateTimer !== null) clearTimeout(invalidateTimer)
      invalidateTimer = setTimeout(flushInvalidations, INVALIDATION_DEBOUNCE_MS)
    }

    setConnectionStatus('reconnecting')
    setOnlineUserIds([])

    const channel = supabase
      .channel(`room:${roomId}`, {
        config: { private: true, presence: { key: userId } },
      })
      .on('broadcast', { event: 'room_event' }, (message) => {
        const invalidation = getRoomEventInvalidation(message.payload, roomId)
        if (!invalidation) return

        if (invalidation.scope === 'room_deleted') {
          scheduleInvalidation('wholeRoom')
        } else if (invalidation.scope === 'room') {
          scheduleInvalidation('room')
        } else if (invalidation.scope === 'members') {
          scheduleInvalidation('members')
        } else {
          scheduleInvalidation('items')
          if (invalidation.refreshVotes) scheduleInvalidation('votes')
        }
      })
      .on('broadcast', { event: 'vote_cast' }, (message) => {
        if (shouldInvalidateVotesForBroadcast(message.payload, roomId)) {
          scheduleInvalidation('votes')
        }
      })
      .on('presence', { event: 'sync' }, () => {
        if (cancelled) return
        setOnlineUserIds(extractOnlineUserIds(channel.presenceState()))
      })
      .subscribe((status) => {
        if (cancelled) return

        if (status === REALTIME_SUBSCRIBE_STATES.SUBSCRIBED) {
          setConnectionStatus('live')
          void channel
            .track({ user_id: userId })
            .catch(() => {
              // Un fallo al publicar presencia no debe tumbar el canal de la sala.
            })
          void invalidateRoom(queryClient, roomId)
          return
        }

        setConnectionStatus('reconnecting')
      })

    return () => {
      cancelled = true
      if (invalidateTimer !== null) clearTimeout(invalidateTimer)
      void supabase.removeChannel(channel)
      resetRoomState()
    }
  }, [
    roomId,
    userId,
    queryClient,
    setConnectionStatus,
    setOnlineUserIds,
    resetRoomState,
  ])
}

import { create } from 'zustand'
import type { DeckVoteValue } from '@/lib/decks'

export type ConnectionStatus = 'live' | 'reconnecting'

export interface VoteDraft {
  itemId: string
  round: number
  value: DeckVoteValue
}

export interface RoomUiState {
  voteDraft: VoteDraft | null
  onlineUserIds: string[]
  connectionStatus: ConnectionStatus
  setVoteDraft: (draft: VoteDraft) => void
  clearVoteDraft: () => void
  setOnlineUserIds: (userIds: string[]) => void
  setConnectionStatus: (status: ConnectionStatus) => void
  resetRoomState: () => void
}

const INITIAL_ROOM_STATE = {
  voteDraft: null,
  onlineUserIds: [],
  connectionStatus: 'reconnecting',
} satisfies Pick<RoomUiState, 'voteDraft' | 'onlineUserIds' | 'connectionStatus'>

/**
 * Estado efímero de la sala: borrador de voto, presencia y conexión.
 * Nunca guarda filas de servidor (esas viven en TanStack Query).
 */
export const useRoomStore = create<RoomUiState>((set) => ({
  voteDraft: INITIAL_ROOM_STATE.voteDraft,
  onlineUserIds: [...INITIAL_ROOM_STATE.onlineUserIds],
  connectionStatus: INITIAL_ROOM_STATE.connectionStatus,
  setVoteDraft: (draft) => set({ voteDraft: draft }),
  clearVoteDraft: () => set({ voteDraft: null }),
  setOnlineUserIds: (userIds) => set({ onlineUserIds: [...userIds] }),
  setConnectionStatus: (status) => set({ connectionStatus: status }),
  resetRoomState: () =>
    set({
      voteDraft: null,
      onlineUserIds: [],
      connectionStatus: 'reconnecting',
    }),
}))

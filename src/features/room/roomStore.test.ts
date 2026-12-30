import { beforeEach, describe, expect, it } from 'vitest'
import { useRoomStore } from './roomStore'

describe('useRoomStore', () => {
  beforeEach(() => {
    useRoomStore.getState().resetRoomState()
  })

  it('arranca con valores efímeros neutros', () => {
    const state = useRoomStore.getState()
    expect(state.voteDraft).toBeNull()
    expect(state.onlineUserIds).toEqual([])
    expect(state.connectionStatus).toBe('reconnecting')
  })

  it('guarda borrador, presencia y conexión, y resetRoomState lo limpia todo', () => {
    const store = useRoomStore.getState()
    store.setVoteDraft({ itemId: 'item-1', round: 1, value: '5' })
    store.setOnlineUserIds(['user-1', 'user-2'])
    store.setConnectionStatus('live')

    expect(useRoomStore.getState().voteDraft).toEqual({
      itemId: 'item-1',
      round: 1,
      value: '5',
    })
    expect(useRoomStore.getState().onlineUserIds).toEqual(['user-1', 'user-2'])
    expect(useRoomStore.getState().connectionStatus).toBe('live')

    useRoomStore.getState().resetRoomState()
    const reset = useRoomStore.getState()
    expect(reset.voteDraft).toBeNull()
    expect(reset.onlineUserIds).toEqual([])
    expect(reset.connectionStatus).toBe('reconnecting')
  })

  it('clearVoteDraft solo borra el borrador', () => {
    const store = useRoomStore.getState()
    store.setVoteDraft({ itemId: 'item-1', round: 2, value: 'coffee' })
    store.setOnlineUserIds(['user-1'])
    store.setConnectionStatus('live')

    useRoomStore.getState().clearVoteDraft()

    expect(useRoomStore.getState().voteDraft).toBeNull()
    expect(useRoomStore.getState().onlineUserIds).toEqual(['user-1'])
    expect(useRoomStore.getState().connectionStatus).toBe('live')
  })
})

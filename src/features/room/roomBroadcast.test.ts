import { describe, expect, it } from 'vitest'
import { isRoomEventPayload, isVoteCastPayload } from './roomBroadcast'

const validVotePayload = {
  roomId: 'room-1',
  itemId: 'item-1',
  round: 2,
  userId: 'user-1',
}

const validRoomEvent = {
  roomId: 'room-1',
  scope: 'items',
  refreshVotes: true,
}

describe('isVoteCastPayload', () => {
  it('acepta un payload válido', () => {
    expect(isVoteCastPayload(validVotePayload)).toBe(true)
  })

  it('rechaza valores nulos, no objetos o campos inválidos', () => {
    expect(isVoteCastPayload(null)).toBe(false)
    expect(isVoteCastPayload(undefined)).toBe(false)
    expect(isVoteCastPayload('texto')).toBe(false)
    expect(isVoteCastPayload({ ...validVotePayload, itemId: 'item-1', round: 0 })).toBe(false)
    expect(isVoteCastPayload({ ...validVotePayload, round: 1.5 })).toBe(false)
    expect(isVoteCastPayload({ ...validVotePayload, itemId: '' })).toBe(false)
    expect(isVoteCastPayload({ itemId: 'item-1', round: 1, userId: 'user-1' })).toBe(false)
    expect(isVoteCastPayload({ ...validVotePayload, roomId: '' })).toBe(false)
    expect(isVoteCastPayload({ itemId: 'item-1', round: 1, userId: 'user-1' })).toBe(false)
  })
})

describe('isRoomEventPayload', () => {
  it('acepta un payload válido', () => {
    expect(isRoomEventPayload(validRoomEvent)).toBe(true)
    for (const scope of ['room', 'room_deleted', 'members', 'items']) {
      expect(isRoomEventPayload({ ...validRoomEvent, scope })).toBe(true)
    }
  })

  it('rechaza valores nulos, no objetos o campos inválidos', () => {
    expect(isRoomEventPayload(null)).toBe(false)
    expect(isRoomEventPayload(undefined)).toBe(false)
    expect(isRoomEventPayload('texto')).toBe(false)
    expect(isRoomEventPayload({ ...validRoomEvent, roomId: '' })).toBe(false)
    expect(isRoomEventPayload({ ...validRoomEvent, scope: 'votes' })).toBe(false)
    expect(isRoomEventPayload({ ...validRoomEvent, refreshVotes: 'sí' })).toBe(false)
    expect(isRoomEventPayload({ roomId: 'room-1', scope: 'items' })).toBe(false)
  })
})

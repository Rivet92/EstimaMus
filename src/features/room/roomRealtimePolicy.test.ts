import { describe, expect, it } from 'vitest'
import {
  getRoomEventInvalidation,
  shouldInvalidateVotesForBroadcast,
} from './roomRealtimePolicy'

const ROOM_ID = 'room-1'

describe('broadcasts room_event', () => {
  it('acepta los avisos válidos de la sala montada', () => {
    expect(
      getRoomEventInvalidation(
        { roomId: ROOM_ID, scope: 'members', refreshVotes: false },
        ROOM_ID,
      ),
    ).toEqual({ scope: 'members', refreshVotes: false })
    expect(
      getRoomEventInvalidation(
        { roomId: ROOM_ID, scope: 'items', refreshVotes: true },
        ROOM_ID,
      ),
    ).toEqual({ scope: 'items', refreshVotes: true })
  })

  it('ignora avisos de otra sala o con payload inválido', () => {
    expect(
      getRoomEventInvalidation(
        { roomId: 'room-2', scope: 'members', refreshVotes: false },
        ROOM_ID,
      ),
    ).toBeNull()
    expect(
      getRoomEventInvalidation({ roomId: ROOM_ID, scope: 'otro', refreshVotes: false }, ROOM_ID),
    ).toBeNull()
    expect(getRoomEventInvalidation(null, ROOM_ID)).toBeNull()
  })
})

describe('broadcast vote_cast', () => {
  const valid = { roomId: ROOM_ID, itemId: 'item-1', round: 1, userId: 'user-1' }

  it('acepta un payload válido de la sala montada', () => {
    expect(shouldInvalidateVotesForBroadcast(valid, ROOM_ID)).toBe(true)
  })

  it('rechaza payloads de otra sala o inválidos', () => {
    expect(shouldInvalidateVotesForBroadcast({ ...valid, roomId: 'room-2' }, ROOM_ID)).toBe(false)
    expect(shouldInvalidateVotesForBroadcast({ ...valid, round: 0 }, ROOM_ID)).toBe(false)
    expect(shouldInvalidateVotesForBroadcast(null, ROOM_ID)).toBe(false)
  })
})

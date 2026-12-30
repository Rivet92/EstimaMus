import { describe, expect, it } from 'vitest'
import { mapMyRoomsRows, type MyRoomRow } from './myRooms'

const BASE_ROW: MyRoomRow = {
  id: 'room-1',
  code: 'ABCDEFGH',
  name: 'Sala 1',
  deck: 'fibonacci',
  deck_suit: 'oros',
  host_id: 'user-1',
  active_item_id: null,
  created_at: '2026-01-01T09:00:00Z',
  role: 'host',
  joined_at: '2026-01-01T10:00:00Z',
  item_count: 3,
  estimated_count: 1,
  last_activity_at: '2026-01-02T10:00:00Z',
}

describe('mapMyRoomsRows', () => {
  it('mapea las filas de la RPC a resúmenes de UI', () => {
    const [summary] = mapMyRoomsRows([BASE_ROW])
    expect(summary).toEqual({
      id: 'room-1',
      code: 'ABCDEFGH',
      name: 'Sala 1',
      deck: 'fibonacci',
      deckSuit: 'oros',
      hostId: 'user-1',
      activeItemId: null,
      createdAt: '2026-01-01T09:00:00Z',
      role: 'host',
      joinedAt: '2026-01-01T10:00:00Z',
      itemCount: 3,
      estimatedCount: 1,
      lastActivityAt: '2026-01-02T10:00:00Z',
    })
  })

  it('usa el palo por defecto si el palo no es válido', () => {
    const [summary] = mapMyRoomsRows([{ ...BASE_ROW, deck_suit: 'no-existe' }])
    expect(summary?.deckSuit).toBe('oros')
  })

  it('usa fibonacci si el mazo no es válido', () => {
    const [summary] = mapMyRoomsRows([{ ...BASE_ROW, deck: 'inventado' }])
    expect(summary?.deck).toBe('fibonacci')
  })

  it('normaliza roles desconocidos a member', () => {
    const [summary] = mapMyRoomsRows([{ ...BASE_ROW, role: 'admin' }])
    expect(summary?.role).toBe('member')
  })

  it('conserva el orden devuelto por la RPC y soporta lista vacía', () => {
    const rows = [
      BASE_ROW,
      { ...BASE_ROW, id: 'room-2', code: 'JKLMNPQR', name: 'Sala 2' },
    ]
    expect(mapMyRoomsRows(rows).map((room) => room.id)).toEqual(['room-1', 'room-2'])
    expect(mapMyRoomsRows([])).toEqual([])
  })
})

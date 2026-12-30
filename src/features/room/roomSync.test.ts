import { describe, expect, it } from 'vitest'
import type { Item, Room } from '@/lib/types'
import { getRoomSyncState } from './roomSync'

const BASE_ROOM: Room = {
  id: 'room-1',
  code: 'ABCD2345',
  name: 'Sala de prueba',
  deck: 'fibonacci',
  deck_suit: 'oros',
  host_id: 'user-1',
  active_item_id: null,
  created_at: '2026-01-01T10:00:00.000Z',
  updated_at: '2026-01-01T10:00:00.000Z',
}

function makeRoom(overrides: Partial<Room> = {}): Room {
  return { ...BASE_ROOM, ...overrides }
}

function makeItem(overrides: Partial<Item> = {}): Item {
  return {
    id: 'item-1',
    room_id: BASE_ROOM.id,
    title: 'Historia',
    description: null,
    status: 'pending',
    round: 0,
    final_value: null,
    estimated_by: null,
    estimated_at: null,
    created_by: 'user-1',
    created_at: '2026-01-01T10:01:00.000Z',
    updated_at: '2026-01-01T10:01:00.000Z',
    ...overrides,
  }
}

describe('getRoomSyncState', () => {
  it('sala vacía → idle', () => {
    expect(getRoomSyncState(makeRoom(), [])).toEqual({ kind: 'idle' })
  })

  it('solo elementos pendientes o estimados → idle', () => {
    const items = [
      makeItem({ id: 'pending', status: 'pending' }),
      makeItem({ id: 'estimated', status: 'estimated', round: 1, final_value: '5' }),
    ]
    expect(getRoomSyncState(makeRoom(), items)).toEqual({ kind: 'idle' })
  })

  it('elemento activo en votación → active con su ronda', () => {
    const item = makeItem({ id: 'active', status: 'voting', round: 2 })
    const room = makeRoom({ active_item_id: item.id })
    expect(getRoomSyncState(room, [item])).toEqual({
      kind: 'active',
      item,
      votesRound: 2,
    })
  })

  it('elemento activo revelado → active con su ronda', () => {
    const item = makeItem({ id: 'active', status: 'revealed', round: 3 })
    const room = makeRoom({ active_item_id: item.id })
    expect(getRoomSyncState(room, [item])).toEqual({
      kind: 'active',
      item,
      votesRound: 3,
    })
  })

  it('elemento activo ausente de items → syncing', () => {
    const room = makeRoom({ active_item_id: 'missing' })
    const pending = makeItem({ id: 'pending', status: 'pending' })
    expect(getRoomSyncState(room, [pending])).toEqual({ kind: 'syncing' })
  })

  it('elemento activo todavía pendiente → syncing', () => {
    const item = makeItem({ id: 'active', status: 'pending', round: 1 })
    const room = makeRoom({ active_item_id: item.id })
    expect(getRoomSyncState(room, [item])).toEqual({ kind: 'syncing' })
  })

  it('elemento activo ya estimado → syncing', () => {
    const item = makeItem({ id: 'active', status: 'estimated', round: 1, final_value: '8' })
    const room = makeRoom({ active_item_id: item.id })
    expect(getRoomSyncState(room, [item])).toEqual({ kind: 'syncing' })
  })

  it('ítem vivo huérfano sin active_item_id → syncing', () => {
    const item = makeItem({ id: 'live', status: 'voting', round: 1 })
    expect(getRoomSyncState(makeRoom({ active_item_id: null }), [item])).toEqual({
      kind: 'syncing',
    })
    const revealed = makeItem({ id: 'live', status: 'revealed', round: 1 })
    expect(getRoomSyncState(makeRoom({ active_item_id: null }), [revealed])).toEqual({
      kind: 'syncing',
    })
  })

  it('elemento activo con ronda 0 → syncing', () => {
    const item = makeItem({ id: 'active', status: 'voting', round: 0 })
    const room = makeRoom({ active_item_id: item.id })
    expect(getRoomSyncState(room, [item])).toEqual({ kind: 'syncing' })
  })
})

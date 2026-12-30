import { describe, expect, it } from 'vitest'
import type { Item, Room } from '@/lib/types'
import {
  getActiveItemIdAfterTransition,
  replaceRoomItem,
  toRoomItem,
  withActiveItemId,
} from './roomTransitions'

const ITEM: Item = {
  id: 'item-1',
  room_id: 'room-1',
  title: 'Historia',
  description: null,
  status: 'pending',
  round: 0,
  final_value: null,
  estimated_by: null,
  estimated_at: null,
  created_by: 'user-1',
  created_at: '2026-01-01T10:00:00.000Z',
  updated_at: '2026-01-01T10:00:00.000Z',
}

const ROOM: Room = {
  id: 'room-1',
  code: 'ABCD2345',
  name: 'Sala',
  deck: 'fibonacci',
  deck_suit: 'oros',
  host_id: 'user-1',
  active_item_id: null,
  created_at: '2026-01-01T10:00:00.000Z',
  updated_at: '2026-01-01T10:00:00.000Z',
}

describe('getActiveItemIdAfterTransition', () => {
  it('iniciar, revelar y nueva ronda mantienen el elemento activo', () => {
    expect(getActiveItemIdAfterTransition('start', 'item-1')).toBe('item-1')
    expect(getActiveItemIdAfterTransition('reveal', 'item-1')).toBe('item-1')
    expect(getActiveItemIdAfterTransition('new_round', 'item-1')).toBe('item-1')
  })

  it('posponer y aceptar liberan la sala', () => {
    expect(getActiveItemIdAfterTransition('postpone', 'item-1')).toBeNull()
    expect(getActiveItemIdAfterTransition('accept', 'item-1')).toBeNull()
  })
})

describe('replaceRoomItem', () => {
  it('sustituye solo el elemento indicado sin mutar el array original', () => {
    const other: Item = { ...ITEM, id: 'item-2', title: 'Otra' }
    const updated: Item = { ...ITEM, status: 'voting', round: 1 }
    const rows = [ITEM, other]

    const result = replaceRoomItem(rows, updated)

    expect(result).toEqual([updated, other])
    expect(result[1]).toBe(other)
    expect(rows[0]).toBe(ITEM)
  })

  it('devuelve un array equivalente si el elemento no está en caché', () => {
    const rows = [ITEM]
    expect(replaceRoomItem(rows, { ...ITEM, id: 'item-9' })).toEqual([ITEM])
  })
})

describe('withActiveItemId', () => {
  it('actualiza active_item_id sin mutar la sala', () => {
    const updated = withActiveItemId(ROOM, 'item-1')
    expect(updated.active_item_id).toBe('item-1')
    expect(updated.name).toBe('Sala')
    expect(ROOM.active_item_id).toBeNull()
  })

  it('devuelve la misma referencia si el valor no cambia', () => {
    expect(withActiveItemId(ROOM, null)).toBe(ROOM)
  })
})

describe('toRoomItem', () => {
  it('normaliza estados válidos y cae a pending con estados desconocidos', () => {
    expect(toRoomItem({ ...ITEM, status: 'revealed' }).status).toBe('revealed')
    expect(toRoomItem({ ...ITEM, status: 'otro' }).status).toBe('pending')
  })
})

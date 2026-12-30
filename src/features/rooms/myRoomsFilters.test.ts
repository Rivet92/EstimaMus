import { describe, expect, it } from 'vitest'
import type { MyRoomSummary } from './myRooms'
import {
  filterMyRooms,
  paginateMyRooms,
  toLocalDateKey,
  type MyRoomsFilters,
} from './myRoomsFilters'

function makeRoom(
  id: string,
  name: string,
  createdAt: string,
  deck: MyRoomSummary['deck'] = 'fibonacci',
): MyRoomSummary {
  return {
    id,
    code: `CODE${id}`,
    name,
    deck,
    deckSuit: 'oros',
    hostId: 'user-1',
    activeItemId: null,
    createdAt,
    role: 'host',
    joinedAt: createdAt,
    itemCount: 0,
    estimatedCount: 0,
    lastActivityAt: createdAt,
  }
}

function localNoonIso(year: number, month: number, day: number): string {
  return new Date(year, month - 1, day, 12, 0, 0).toISOString()
}

const BASE_FILTERS: MyRoomsFilters = {
  query: '',
  deck: '',
  fromDate: '',
  toDate: '',
}

describe('filterMyRooms', () => {
  const rooms = [
    makeRoom('1', 'Sprint de Otoño', localNoonIso(2026, 1, 10), 'fibonacci'),
    makeRoom('2', 'Refactor sesión', localNoonIso(2026, 2, 20), 'powers_of_two'),
    makeRoom('3', 'Planificación Q1', localNoonIso(2026, 3, 5), 'tshirt'),
  ]

  it('devuelve todas las salas sin filtros', () => {
    expect(filterMyRooms(rooms, BASE_FILTERS)).toHaveLength(3)
  })

  it('busca por nombre sin distinguir mayúsculas ni tildes', () => {
    expect(filterMyRooms(rooms, { ...BASE_FILTERS, query: 'OTOÑO' })[0]?.id).toBe('1')
    expect(filterMyRooms(rooms, { ...BASE_FILTERS, query: 'sesion' })[0]?.id).toBe('2')
    expect(filterMyRooms(rooms, { ...BASE_FILTERS, query: '  q1 ' })[0]?.id).toBe('3')
  })

  it('filtra por fecha local de creación desde y hasta', () => {
    expect(
      filterMyRooms(rooms, { ...BASE_FILTERS, fromDate: '2026-02-01' }).map((room) => room.id),
    ).toEqual(['2', '3'])
    expect(
      filterMyRooms(rooms, { ...BASE_FILTERS, toDate: '2026-02-20' }).map((room) => room.id),
    ).toEqual(['1', '2'])
    expect(
      filterMyRooms(rooms, {
        ...BASE_FILTERS,
        fromDate: '2026-02-01',
        toDate: '2026-02-28',
      }).map((room) => room.id),
    ).toEqual(['2'])
  })

  it('filtra por tipo de mazo', () => {
    expect(
      filterMyRooms(rooms, { ...BASE_FILTERS, deck: 'powers_of_two' }).map((room) => room.id),
    ).toEqual(['2'])
    expect(filterMyRooms(rooms, { ...BASE_FILTERS, deck: 'fibonacci_modified' })).toEqual([])
  })

  it('combina nombre, mazo y rango de fechas', () => {
    expect(
      filterMyRooms(rooms, {
        ...BASE_FILTERS,
        query: 'plan',
        deck: 'tshirt',
        fromDate: '2026-03-01',
        toDate: '2026-03-31',
      }).map((room) => room.id),
    ).toEqual(['3'])
    expect(
      filterMyRooms(rooms, {
        ...BASE_FILTERS,
        query: 'plan',
        deck: 'fibonacci',
        fromDate: '2026-03-01',
        toDate: '2026-03-31',
      }),
    ).toEqual([])
  })

  it('excluye salas con fecha inválida cuando hay filtro de fecha', () => {
    const withInvalid = [...rooms, makeRoom('4', 'Sin fecha', 'no-es-fecha')]
    expect(
      filterMyRooms(withInvalid, { ...BASE_FILTERS, fromDate: '2026-01-01' }).map(
        (room) => room.id,
      ),
    ).toEqual(['1', '2', '3'])
  })

  it('convierte a fecha local YYYY-MM-DD y devuelve vacío para fechas inválidas', () => {
    expect(toLocalDateKey(localNoonIso(2026, 12, 29))).toBe('2026-12-29')
    expect(toLocalDateKey('')).toBe('')
    expect(toLocalDateKey('no-es-fecha')).toBe('')
  })
})

describe('paginateMyRooms', () => {
  const rooms = Array.from({ length: 14 }, (_, index) =>
    makeRoom(String(index + 1), `Sala ${index + 1}`, localNoonIso(2026, 1, index + 1)),
  )

  it('reparte las salas por páginas y calcula el rango visible', () => {
    const first = paginateMyRooms(rooms, 1)
    expect(first.items).toHaveLength(6)
    expect(first).toMatchObject({
      page: 1,
      totalPages: 3,
      totalItems: 14,
      startItem: 1,
      endItem: 6,
    })

    const last = paginateMyRooms(rooms, 3)
    expect(last.items.map((room) => room.id)).toEqual(['13', '14'])
    expect(last).toMatchObject({
      page: 3,
      totalPages: 3,
      startItem: 13,
      endItem: 14,
    })
  })

  it('acota páginas fuera de rango y admite tamaños personalizados', () => {
    expect(paginateMyRooms(rooms, 0).page).toBe(1)
    expect(paginateMyRooms(rooms, 99).page).toBe(3)
    expect(paginateMyRooms(rooms, Number.NaN).page).toBe(1)

    const custom = paginateMyRooms(rooms, 2, 10)
    expect(custom.items).toHaveLength(4)
    expect(custom.totalPages).toBe(2)
  })

  it('devuelve una página vacía coherente cuando no hay salas', () => {
    expect(paginateMyRooms([], 4)).toEqual({
      items: [],
      page: 1,
      totalPages: 1,
      totalItems: 0,
      startItem: 0,
      endItem: 0,
    })
  })
})

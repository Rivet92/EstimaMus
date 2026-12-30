import type { DeckId } from '@/lib/decks'
import type { MyRoomSummary } from './myRooms'

export const MY_ROOMS_PAGE_SIZE = 6

export interface MyRoomsFilters {
  query: string
  deck: DeckId | ''
  fromDate: string
  toDate: string
}

export interface MyRoomsPage {
  items: MyRoomSummary[]
  page: number
  totalPages: number
  totalItems: number
  startItem: number
  endItem: number
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .trim()
}

/** Devuelve la fecha local `YYYY-MM-DD` de un instante ISO, o cadena vacía si es inválido. */
export function toLocalDateKey(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Filtra las salas por nombre, mazo y rango de creación. */
export function filterMyRooms(
  rooms: readonly MyRoomSummary[],
  filters: MyRoomsFilters,
): MyRoomSummary[] {
  const query = normalizeSearchText(filters.query)
  const { deck, fromDate, toDate } = filters

  return rooms.filter((room) => {
    if (deck && room.deck !== deck) {
      return false
    }

    if (query && !normalizeSearchText(room.name).includes(query)) {
      return false
    }

    if (fromDate || toDate) {
      const createdKey = toLocalDateKey(room.createdAt)
      if (!createdKey) return false
      if (fromDate && createdKey < fromDate) return false
      if (toDate && createdKey > toDate) return false
    }

    return true
  })
}

/** Pagina las salas y acota la página solicitada al rango válido. */
export function paginateMyRooms(
  rooms: readonly MyRoomSummary[],
  requestedPage: number,
  pageSize: number = MY_ROOMS_PAGE_SIZE,
): MyRoomsPage {
  const safePageSize = Math.max(1, Math.floor(pageSize))
  const totalItems = rooms.length
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize))
  const numericPage = Math.floor(requestedPage)
  const page = Math.min(
    Math.max(1, Number.isFinite(numericPage) ? numericPage : 1),
    totalPages,
  )
  const startIndex = (page - 1) * safePageSize
  const items = rooms.slice(startIndex, startIndex + safePageSize)

  return {
    items,
    page,
    totalPages,
    totalItems,
    startItem: totalItems === 0 ? 0 : startIndex + 1,
    endItem: totalItems === 0 ? 0 : startIndex + items.length,
  }
}

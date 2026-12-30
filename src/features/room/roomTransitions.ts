import { isItemStatus, type Item, type Room } from '@/lib/types'

export type ItemRowLike = Omit<Item, 'status'> & { status: string }

/** Normaliza el estado de una fila de `items` devuelta por una RPC. */
export function toRoomItem(row: ItemRowLike): Item {
  return { ...row, status: isItemStatus(row.status) ? row.status : 'pending' }
}

export type HostTransitionKind = 'start' | 'reveal' | 'new_round' | 'postpone' | 'accept'

/**
 * Valor de `rooms.active_item_id` tras una transición del anfitrión.
 * Iniciar, revelar y abrir ronda mantienen el elemento como activo;
 * posponer y aceptar liberan la sala.
 */
export function getActiveItemIdAfterTransition(
  kind: HostTransitionKind,
  itemId: string,
): string | null {
  return kind === 'postpone' || kind === 'accept' ? null : itemId
}

/** Sustituye la fila del elemento en la lista cacheada sin mutar el array. */
export function replaceRoomItem(items: readonly Item[], item: Item): Item[] {
  return items.map((existing) => (existing.id === item.id ? item : existing))
}

/** Devuelve la sala con el elemento activo indicado, preservando el resto de campos. */
export function withActiveItemId(room: Room, activeItemId: string | null): Room {
  return room.active_item_id === activeItemId ? room : { ...room, active_item_id: activeItemId }
}

import type { Item, ItemStatus, Room } from '@/lib/types'

/** Un elemento está vivo en la mesa cuando se está votando o ya se ha revelado. */
export function isLiveItemStatus(status: ItemStatus): boolean {
  return status === 'voting' || status === 'revealed'
}

export type RoomSyncState =
  | { kind: 'syncing' }
  | { kind: 'idle' }
  | { kind: 'active'; item: Item; votesRound: number }

/**
 * Interpreta de forma tolerante la combinación de `room` e `items`, que pueden
 * llegar en desorden por Realtime. Nunca devuelve un estado activo si los datos
 * están a medio sincronizar.
 */
export function getRoomSyncState(room: Room, items: readonly Item[]): RoomSyncState {
  const activeItemId = room.active_item_id

  if (activeItemId === null) {
    const hasOrphanLiveItem = items.some((item) => isLiveItemStatus(item.status))
    return hasOrphanLiveItem ? { kind: 'syncing' } : { kind: 'idle' }
  }

  const activeItem = items.find((item) => item.id === activeItemId) ?? null
  if (!activeItem) return { kind: 'syncing' }
  if (activeItem.status !== 'voting' && activeItem.status !== 'revealed') {
    return { kind: 'syncing' }
  }
  if (activeItem.round < 1) return { kind: 'syncing' }

  return { kind: 'active', item: activeItem, votesRound: activeItem.round }
}

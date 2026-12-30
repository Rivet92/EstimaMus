import type { Database } from './database.types'

/** Uniones de valores controlados por CHECK en la base de datos. */
export const ITEM_STATUSES = ['pending', 'voting', 'revealed', 'estimated'] as const
export type ItemStatus = (typeof ITEM_STATUSES)[number]

export type RoomRole = 'host' | 'member'

export function isItemStatus(value: string): value is ItemStatus {
  return (ITEM_STATUSES as readonly string[]).includes(value)
}

/** Normaliza el rol tal y como llega de la base de datos. */
export function normalizeRole(role: string): RoomRole {
  return role === 'host' ? 'host' : 'member'
}

/** Alias de conveniencia sobre las filas de `Database`. */
export type Profile = Database['public']['Tables']['profiles']['Row']
export type Room = Database['public']['Tables']['rooms']['Row']
export type RoomMemberRow = Database['public']['Tables']['room_members']['Row']
type ItemRow = Database['public']['Tables']['items']['Row']
export type Item = Omit<ItemRow, 'status'> & {
  status: ItemStatus
}
export type Vote = Database['public']['Tables']['votes']['Row']

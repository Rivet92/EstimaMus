import { DEFAULT_SUIT, isSuit, type Suit } from '@/lib/cards'
import { isDeckId, type DeckId } from '@/lib/decks'
import { supabase } from '@/lib/supabase'
import { normalizeRole, type RoomRole } from '@/lib/types'

export interface MyRoomSummary {
  id: string
  code: string
  name: string
  deck: DeckId
  deckSuit: Suit
  hostId: string
  activeItemId: string | null
  createdAt: string
  role: RoomRole
  joinedAt: string
  itemCount: number
  estimatedCount: number
  lastActivityAt: string
}

export interface MyRoomRow {
  id: string
  code: string
  name: string
  deck: string
  deck_suit: string
  host_id: string
  active_item_id: string | null
  created_at: string
  role: string
  joined_at: string
  item_count: number
  estimated_count: number
  last_activity_at: string
}

/** Mapea las filas de la RPC `get_my_rooms` a resúmenes de UI. */
export function mapMyRoomsRows(rows: readonly MyRoomRow[]): MyRoomSummary[] {
  return rows.map((row) => ({
    id: row.id,
    code: row.code,
    name: row.name,
    deck: isDeckId(row.deck) ? row.deck : 'fibonacci',
    deckSuit: isSuit(row.deck_suit) ? row.deck_suit : DEFAULT_SUIT,
    hostId: row.host_id,
    activeItemId: row.active_item_id,
    createdAt: row.created_at,
    role: normalizeRole(row.role),
    joinedAt: row.joined_at,
    itemCount: row.item_count,
    estimatedCount: row.estimated_count,
    lastActivityAt: row.last_activity_at,
  }))
}

/**
 * Carga las salas del usuario autenticado con una única RPC agregada
 * (`get_my_rooms`), ya ordenadas por última actividad.
 */
export async function fetchMyRooms(): Promise<MyRoomSummary[]> {
  const { data, error } = await supabase.rpc('get_my_rooms')
  if (error) throw error
  return mapMyRoomsRows(data ?? [])
}

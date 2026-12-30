import { normalizeRole, type Item } from '@/lib/types'
import type { RoomMember } from './types'
import { toRoomItem, type ItemRowLike } from './roomTransitions'

export interface MembershipRow {
  user_id: string
  role: string
  joined_at: string
  profiles?: unknown
}

/** Combina cada membresía con su perfil público y ordena: anfitrión primero, luego por nombre. */
export function mapRoomMembers(rows: readonly MembershipRow[]): RoomMember[] {
  const members: RoomMember[] = rows.map((membership) => {
    const embedded = membership.profiles
    const profile =
      typeof embedded === 'object' && embedded !== null && !Array.isArray(embedded)
        ? (embedded as { display_name?: unknown; avatar_url?: unknown })
        : null
    return {
      userId: membership.user_id,
      displayName:
        typeof profile?.display_name === 'string' && profile.display_name.length > 0
          ? profile.display_name
          : 'Jugador',
      avatarUrl: typeof profile?.avatar_url === 'string' ? profile.avatar_url : null,
      role: normalizeRole(membership.role),
      joinedAt: membership.joined_at,
    }
  })

  members.sort((a, b) => {
    if (a.role !== b.role) return a.role === 'host' ? -1 : 1
    return a.displayName.localeCompare(b.displayName, 'es')
  })

  return members
}

/** Normaliza el estado de cada elemento; un estado desconocido cae a `pending`. */
export function mapRoomItems(rows: readonly ItemRowLike[]): Item[] {
  return rows.map(toRoomItem)
}

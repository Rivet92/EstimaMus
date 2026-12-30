import { describe, expect, it } from 'vitest'
import type { Item } from '@/lib/types'
import { mapRoomItems, mapRoomMembers } from './roomMappers'

describe('mapRoomMembers', () => {
  const row = (overrides: Partial<Parameters<typeof mapRoomMembers>[0][number]>) => ({
    user_id: 'u1',
    role: 'member',
    joined_at: '2026-01-01T00:00:00Z',
    profiles: { display_name: 'Ana', avatar_url: 'https://example.com/a.png' },
    ...overrides,
  })

  it('mapea perfiles y ordena anfitrión primero y luego por nombre', () => {
    const result = mapRoomMembers([
      row({ user_id: 'u2', profiles: { display_name: 'Zoe', avatar_url: null } }),
      row({ user_id: 'u3', role: 'host', profiles: { display_name: 'Ana', avatar_url: null } }),
      row({ user_id: 'u1', profiles: { display_name: 'Bruno', avatar_url: 'https://x/y.png' } }),
    ])

    expect(result.map((member) => member.displayName)).toEqual(['Ana', 'Bruno', 'Zoe'])
    expect(result[0]?.role).toBe('host')
    expect(result[0]?.avatarUrl).toBeNull()
    expect(result[1]?.avatarUrl).toBe('https://x/y.png')
  })

  it('usa los valores por defecto cuando no hay perfil válido o el nombre está vacío', () => {
    const result = mapRoomMembers([
      row({ user_id: 'u1', profiles: null }),
      row({ user_id: 'u2', profiles: [] }),
      row({ user_id: 'u3', profiles: { display_name: '', avatar_url: 7 } }),
    ])

    for (const member of result) {
      expect(member.displayName).toBe('Jugador')
      expect(member.avatarUrl).toBeNull()
    }
  })

  it('normaliza roles desconocidos a member', () => {
    const result = mapRoomMembers([row({ role: 'admin' })])
    expect(result[0]?.role).toBe('member')
  })
})

describe('mapRoomItems', () => {
  const base: Omit<Item, 'status'> = {
    id: 'i1',
    room_id: 'r1',
    title: 'Historia',
    description: null,
    round: 0,
    final_value: null,
    estimated_by: null,
    estimated_at: null,
    created_by: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  }

  it('normaliza estados desconocidos a pending y conserva los válidos', () => {
    const result = mapRoomItems([
      { ...base, status: 'voting' },
      { ...base, status: 'inventado' },
    ])

    expect(result.map((item) => item.status)).toEqual(['voting', 'pending'])
  })
})

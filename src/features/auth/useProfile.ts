import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Profile } from '@/lib/types'

/** Clave de TanStack Query para el perfil público de un usuario. */
export function profileKey(userId: string | undefined) {
  return ['profile', userId] as const
}

/**
 * Lee el perfil propio mediante RPC. La tabla `profiles` solo permite leer
 * `id`, `display_name` y `avatar_url` a otros miembros; los términos y fechas
 * propios se obtienen aquí sin exponerlos a terceros.
 */
export async function fetchProfile(userId: string): Promise<Profile | null> {
  if (!userId) return null
  const { data, error } = await supabase.rpc('get_my_profile').maybeSingle()
  if (error) throw error
  return data ?? null
}

/** Perfil del usuario autenticado (nombre visible y avatar). */
export function useProfile(userId: string | undefined) {
  return useQuery<Profile | null>({
    queryKey: profileKey(userId),
    enabled: Boolean(userId),
    queryFn: async () => {
      if (!userId) return null
      return fetchProfile(userId)
    },
  })
}

import type { Json } from '@/lib/database.types'
import { getRpcErrorToken } from '@/lib/rpcErrors'
import { supabase } from '@/lib/supabase'

export const EXPORT_DATA_ERROR = 'No se pudieron obtener tus datos. Inténtalo de nuevo.'
export const DELETE_ACCOUNT_ERROR = 'No se pudo eliminar la cuenta. Inténtalo de nuevo.'
export const UPDATE_PROFILE_ERROR = 'No se pudo actualizar el perfil. Inténtalo de nuevo.'
export const ACCEPT_TERMS_ERROR = 'No se pudieron guardar los términos. Inténtalo de nuevo.'

/** Descarga los datos personales del usuario autenticado desde el servidor. */
export async function exportMyData(): Promise<Json> {
  const { data, error } = await supabase.rpc('export_my_data')
  if (error) throw new Error(EXPORT_DATA_ERROR)
  if (data === null) throw new Error(EXPORT_DATA_ERROR)
  return data
}

/**
 * Elimina la cuenta del usuario autenticado y todos sus datos asociados.
 * Si el servidor devuelve un token de negocio conocido (p. ej. salas alojadas
 * pendientes de transferir), se conserva para que la UI muestre su mensaje.
 */
export async function deleteMyAccount(): Promise<void> {
  const { error } = await supabase.rpc('delete_my_account')
  if (!error) return
  if (getRpcErrorToken(error) !== null) throw error
  throw new Error(DELETE_ACCOUNT_ERROR)
}

/** Actualiza el nombre visible del usuario autenticado. */
export async function updateMyProfile(displayName: string): Promise<void> {
  const { error } = await supabase.rpc('update_my_profile', { p_display_name: displayName })
  if (error) throw new Error(UPDATE_PROFILE_ERROR)
}

/** Registra la aceptación de la versión vigente de los términos. */
export async function acceptTerms(version: string): Promise<void> {
  const { error } = await supabase.rpc('accept_terms', { p_version: version })
  if (error) throw new Error(ACCEPT_TERMS_ERROR)
}

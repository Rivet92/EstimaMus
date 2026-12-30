/**
 * Extrae los `user_id` únicos y válidos de un estado de presencia de Supabase Realtime.
 * Es tolerante a payloads mal formados o presencias múltiples del mismo usuario.
 */
export function extractOnlineUserIds(presenceState: Record<string, readonly unknown[]>): string[] {
  const onlineIds = new Set<string>()
  for (const presences of Object.values(presenceState)) {
    for (const presence of presences) {
      if (typeof presence !== 'object' || presence === null) continue
      const userId = (presence as { user_id?: unknown }).user_id
      if (typeof userId === 'string' && userId.length > 0) {
        onlineIds.add(userId)
      }
    }
  }
  return [...onlineIds]
}

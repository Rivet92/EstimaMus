import type { PostgrestError } from '@supabase/supabase-js'

export interface RpcResultLike<T> {
  data: T | null
  error: PostgrestError | { message: string } | null
}

/**
 * Desempaqueta una respuesta de Supabase RPC: lanza el error del servidor si
 * existe o `missingToken` cuando no llega `data`.
 */
export async function expectRpcData<T>(
  request: PromiseLike<RpcResultLike<T>>,
  missingToken: string,
): Promise<T> {
  const { data, error } = await request
  if (error) throw error
  if (data === null || data === undefined) throw new Error(missingToken)
  return data
}

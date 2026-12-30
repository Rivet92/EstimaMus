import { QueryClient } from '@tanstack/react-query'
import { getErrorMessage, getRpcErrorToken } from './rpcErrors'

const MAX_NETWORK_RETRIES = 2

const NETWORK_ERROR_PATTERN =
  /failed to fetch|fetch failed|networkerror|network request failed|load failed|err_network|econnrefused|enotfound|timed? ?out/i

function isNetworkError(error: unknown): boolean {
  if (error instanceof TypeError) return true
  const message = getErrorMessage(error) ?? (error instanceof Error ? error.message : null)
  return message !== null && NETWORK_ERROR_PATTERN.test(message)
}

/**
 * Decide si una consulta fallida debe reintentarse:
 * nunca se reintentan los errores de negocio de las RPC ni errores desconocidos;
 * solo fallos de red, con un máximo de `MAX_NETWORK_RETRIES` reintentos.
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (getRpcErrorToken(error) !== null) return false
  if (!isNetworkError(error)) return false
  return failureCount < MAX_NETWORK_RETRIES
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      retry: shouldRetryQuery,
    },
    mutations: {
      retry: false,
    },
  },
})

/**
 * Traducción de los tokens de error estables que devuelven las RPC de Supabase.
 * Ningún mensaje crudo de Postgres/Supabase debe llegar a la interfaz.
 */
export const RPC_ERROR_MESSAGES = {
  NOT_AUTHENTICATED: 'Tu sesión ha caducado. Vuelve a iniciar sesión.',
  INVALID_NAME: 'El nombre de la sala no es válido.',
  INVALID_SUIT: 'El palo elegido no es válido.',
  INVALID_DECK: 'El mazo elegido no es válido.',
  CODE_GENERATION_FAILED: 'No se pudo crear la sala. Inténtalo de nuevo.',
  ROOM_NOT_FOUND: 'No existe ninguna sala con ese código.',
  NOT_MEMBER: 'No perteneces a esta sala.',
  NOT_HOST: 'Solo el anfitrión puede realizar esta acción.',
  ITEM_NOT_FOUND: 'El elemento ya no existe.',
  ITEM_NOT_PENDING: 'Solo se pueden modificar elementos pendientes o activos.',
  INVALID_TITLE: 'El título no es válido.',
  INVALID_DESCRIPTION: 'La descripción no es válida.',
  ROOM_BUSY: 'Ya hay un elemento en votación. Acéptalo o pospónlo antes de iniciar otro.',
  INVALID_STATE: 'La sala ha cambiado de estado. Actualiza e inténtalo de nuevo.',
  NO_VOTES: 'Todavía no hay votos en esta ronda.',
  INVALID_SCORE: 'La estimación debe ser un valor válido del mazo.',
  INVALID_VALUE: 'Ese voto no es válido.',
  ROOM_FULL: 'La sala está completa (máximo 50 participantes).',
  HOST_CANNOT_LEAVE:
    'El anfitrión no puede salir de la sala. Transfiere el rol a otra persona o elimina la sala.',
  CANNOT_TRANSFER_TO_SELF: 'No puedes transferirte el rol de anfitrión a ti mismo.',
  HOSTED_ROOMS_REMAIN:
    'Antes de eliminar tu cuenta, transfiere el rol de anfitrión o elimina las salas que compartes con otras personas.',
  TOO_MANY_ROOMS: 'Has creado demasiadas salas en la última hora. Inténtalo de nuevo más tarde.',
  MEMBER_NOT_FOUND: 'Esa persona ya no pertenece a la sala.',
  CANNOT_REMOVE_SELF: 'No puedes expulsarte a ti mismo de la sala.',
  ROOM_HAS_ITEMS: 'No se puede cambiar el mazo de una sala que ya tiene elementos.',
  ROOM_ITEM_LIMIT: 'La sala ha alcanzado el máximo de 200 elementos.',
  INVALID_DISPLAY_NAME: 'El nombre visible no es válido.',
  INVALID_TERMS_VERSION: 'La versión de los términos no es válida.',
  PROFILE_NOT_FOUND: 'No se encontró tu perfil.',
  USER_NOT_FOUND: 'La cuenta ya no existe.',
} as const

export type RpcErrorToken = keyof typeof RPC_ERROR_MESSAGES

const RPC_ERROR_TOKENS = Object.keys(RPC_ERROR_MESSAGES) as RpcErrorToken[]

const DEFAULT_ERROR_MESSAGE = 'Ha ocurrido un error inesperado. Inténtalo de nuevo.'

/** Extrae `message` de un error de forma segura; nunca lanza. */
export function getErrorMessage(error: unknown): string | null {
  try {
    if (typeof error === 'string') {
      return error
    }

    if (typeof error === 'object' && error !== null && 'message' in error) {
      const message = (error as { message?: unknown }).message
      if (typeof message === 'string') {
        return message
      }
    }
  } catch {
    // Un getter problemático en el error no debe romper la traducción.
  }

  return null
}

/** Busca un token conocido en el mensaje del error; nunca lanza. */
export function getRpcErrorToken(error: unknown): string | null {
  const message = getErrorMessage(error)
  if (!message) return null

  for (const token of RPC_ERROR_TOKENS) {
    if (message.includes(token)) {
      return token
    }
  }

  return null
}

/** Indica si el error contiene exactamente el token indicado. */
export function isRpcError(error: unknown, token: string): boolean {
  return getRpcErrorToken(error) === token
}

/**
 * Devuelve el mensaje en español del token reconocido o `fallback`.
 * Nunca devuelve el mensaje crudo del error.
 */
export function translateRpcError(error: unknown, fallback = DEFAULT_ERROR_MESSAGE): string {
  const token = getRpcErrorToken(error)
  if (!token) return fallback
  return RPC_ERROR_MESSAGES[token as RpcErrorToken]
}

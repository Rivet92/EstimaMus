/** Clave de sessionStorage donde se recuerda el destino tras iniciar sesión. */
export const AUTH_DESTINATION_KEY = 'estimamus:auth-next'

// Caracteres de control C0, DEL y C1: nunca deben formar parte de una ruta interna.
function hasControlCharacter(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)
    if (code <= 0x1f || (code >= 0x7f && code <= 0x9f)) {
      return true
    }
  }
  return false
}

/**
 * Sanea una ruta de destino para evitar redirecciones abiertas.
 * Solo admite rutas internas que empiezan por una única `/`, sin `\` ni caracteres de control.
 */
export function sanitizeNextPath(value: string | null | undefined, fallback = '/'): string {
  if (typeof value !== 'string' || value.length === 0) {
    return fallback
  }

  if (!value.startsWith('/') || value.startsWith('//')) {
    return fallback
  }

  if (value.includes('\\') || hasControlCharacter(value)) {
    return fallback
  }

  return value
}

function getSessionStorage(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage
  } catch {
    return null
  }
}

/** Guarda en sessionStorage el destino saneado; tolera que el almacenamiento falle. */
export function rememberAuthDestination(path: string): void {
  try {
    const storage = getSessionStorage()
    if (!storage) return
    storage.setItem(AUTH_DESTINATION_KEY, sanitizeNextPath(path))
  } catch {
    // sessionStorage puede no estar disponible (modo privado, cuota, permisos…).
  }
}

/** Lee el destino saneado sin eliminarlo, para reintentos tras un error de OAuth. */
export function peekAuthDestination(): string {
  try {
    const storage = getSessionStorage()
    if (!storage) return '/'
    return sanitizeNextPath(storage.getItem(AUTH_DESTINATION_KEY))
  } catch {
    return '/'
  }
}

/** Lee, elimina y devuelve el destino saneado; si no existe o no es seguro, devuelve `/`. */
export function consumeAuthDestination(): string {
  try {
    const storage = getSessionStorage()
    if (!storage) return '/'
    const value = storage.getItem(AUTH_DESTINATION_KEY)
    storage.removeItem(AUTH_DESTINATION_KEY)
    return sanitizeNextPath(value)
  } catch {
    return '/'
  }
}

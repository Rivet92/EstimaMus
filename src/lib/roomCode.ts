/** Alfabeto de códigos de sala: 30 símbolos sin caracteres ambiguos (0, 1, I, L, O, U). */
export const ROOM_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ'

/** Longitud fija de un código de sala. */
export const ROOM_CODE_LENGTH = 8

/** Patrón exacto de un código de sala normalizado. */
export const ROOM_CODE_PATTERN = /^[23456789ABCDEFGHJKMNPQRSTVWXYZ]{8}$/

/** Normaliza un código introducido por una persona: quita espacios y pasa a mayúsculas. */
export function normalizeRoomCode(input: string): string {
  return input.trim().toUpperCase()
}

/** Comprueba que el código, una vez normalizado, tiene 8 caracteres del alfabeto permitido. */
export function isValidRoomCode(input: string): boolean {
  return ROOM_CODE_PATTERN.test(normalizeRoomCode(input))
}

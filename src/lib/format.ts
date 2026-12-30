const dateTimeFormatter = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

const dateFormatter = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'medium',
})

/**
 * Formatea una fecha ISO en español (fecha media, sin hora).
 * Devuelve una cadena vacía si el valor no representa una fecha válida.
 */
export function formatDateEs(value: string): string {
  if (!value) return ''

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  return dateFormatter.format(date)
}

/**
 * Formatea una fecha ISO en español (fecha media y hora corta).
 * Devuelve una cadena vacía si el valor no representa una fecha válida.
 */
export function formatDateTimeEs(value: string): string {
  if (!value) return ''

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  return dateTimeFormatter.format(date)
}

const decimalFormatterEs = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

/** Formatea un número con un decimal en español (para media y mediana). */
export function formatDecimalEs1(value: number): string {
  return decimalFormatterEs.format(value)
}

/** Iniciales de hasta dos palabras para avatares; `'J'` si no hay nombre. */
export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return 'J'
  const first = words[0]?.[0] ?? 'J'
  const second = words.length > 1 ? (words[1]?.[0] ?? '') : ''
  return `${first}${second}`.toLocaleUpperCase('es')
}

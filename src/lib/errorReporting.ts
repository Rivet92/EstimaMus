export type ErrorContext = Record<string, unknown>
export type ErrorReporter = (error: unknown, context?: ErrorContext) => void

/**
 * Reporte centralizado de errores no controlados.
 * Nunca lanza y no debe recibir datos personales: solo contexto técnico
 * (ruta, componente, código de error). El receptor es sustituible en tests o
 * para integrar un proveedor externo.
 */
let customReporter: ErrorReporter | null = null

function defaultReporter(error: unknown, context?: ErrorContext): void {
  if (context) {
    console.error('Error no controlado en EstimaMus', error, context)
  } else {
    console.error('Error no controlado en EstimaMus', error)
  }
}

export function setErrorReporter(reporter: ErrorReporter | null): void {
  customReporter = reporter
}

export function reportError(error: unknown, context?: ErrorContext): void {
  try {
    const reporter = customReporter ?? defaultReporter
    reporter(error, context)
  } catch {
    // Un reporter defectuoso nunca debe tumbar la aplicación.
  }
}

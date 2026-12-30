import { afterEach, describe, expect, it, vi } from 'vitest'
import { reportError, setErrorReporter } from './errorReporting'

describe('reportError', () => {
  afterEach(() => {
    setErrorReporter(null)
    vi.restoreAllMocks()
  })

  it('usa el reporter inyectado recibiendo error y contexto', () => {
    const reporter = vi.fn()
    setErrorReporter(reporter)

    const error = new Error('boom')
    reportError(error, { component: 'RoomLive' })

    expect(reporter).toHaveBeenCalledWith(error, { component: 'RoomLive' })
  })

  it('sin reporter usa console.error por defecto', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    reportError('fallo', { route: '/sala/ABCDEFGH' })

    expect(consoleError).toHaveBeenCalledWith(
      'Error no controlado en EstimaMus',
      'fallo',
      { route: '/sala/ABCDEFGH' },
    )
  })

  it('no lanza aunque el error sea raro o el reporter falle', () => {
    setErrorReporter(() => {
      throw new Error('reporter roto')
    })

    const weirdError = {
      get message(): string {
        throw new Error('getter roto')
      },
    }

    expect(() => reportError(null)).not.toThrow()
    expect(() => reportError(undefined)).not.toThrow()
    expect(() => reportError(Symbol('x'))).not.toThrow()
    expect(() => reportError(weirdError)).not.toThrow()
  })
})

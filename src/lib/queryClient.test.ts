import { describe, expect, it } from 'vitest'
import { queryClient, shouldRetryQuery } from './queryClient'

describe('queryClient', () => {
  it('no reintenta errores RPC de negocio ni errores desconocidos', () => {
    expect(shouldRetryQuery(0, { message: 'ROOM_BUSY' })).toBe(false)
    expect(shouldRetryQuery(0, { message: 'permission denied for table rooms' })).toBe(false)
    expect(shouldRetryQuery(0, new Error('algo raro'))).toBe(false)
  })

  it('reintenta errores de red como máximo dos veces', () => {
    expect(shouldRetryQuery(0, new TypeError('Failed to fetch'))).toBe(true)
    expect(shouldRetryQuery(1, new TypeError('Failed to fetch'))).toBe(true)
    expect(shouldRetryQuery(2, new TypeError('Failed to fetch'))).toBe(false)
    expect(shouldRetryQuery(0, { message: 'TypeError: NetworkError when attempting to fetch resource.' })).toBe(true)
  })

  it('configura valores por defecto coherentes', () => {
    const defaults = queryClient.getDefaultOptions()
    expect(defaults.queries?.refetchOnWindowFocus).toBe(true)
    expect(defaults.queries?.refetchOnReconnect).toBe(true)
    expect(defaults.mutations?.retry).toBe(false)
  })
})

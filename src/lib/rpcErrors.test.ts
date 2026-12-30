import { describe, expect, it } from 'vitest'
import {
  RPC_ERROR_MESSAGES,
  getRpcErrorToken,
  isRpcError,
  translateRpcError,
} from './rpcErrors'

describe('rpcErrors', () => {
  it('reconoce y traduce todos los tokens conocidos', () => {
    const expectedTokens = [
      'NOT_AUTHENTICATED',
      'INVALID_NAME',
      'INVALID_SUIT',
      'INVALID_DECK',
      'CODE_GENERATION_FAILED',
      'ROOM_NOT_FOUND',
      'NOT_MEMBER',
      'NOT_HOST',
      'ITEM_NOT_FOUND',
      'ITEM_NOT_PENDING',
      'INVALID_TITLE',
      'INVALID_DESCRIPTION',
      'ROOM_BUSY',
      'INVALID_STATE',
      'NO_VOTES',
      'INVALID_SCORE',
      'INVALID_VALUE',
      'ROOM_FULL',
      'HOST_CANNOT_LEAVE',
      'CANNOT_TRANSFER_TO_SELF',
      'HOSTED_ROOMS_REMAIN',
      'TOO_MANY_ROOMS',
      'MEMBER_NOT_FOUND',
      'CANNOT_REMOVE_SELF',
      'ROOM_HAS_ITEMS',
      'ROOM_ITEM_LIMIT',
      'INVALID_DISPLAY_NAME',
      'INVALID_TERMS_VERSION',
      'PROFILE_NOT_FOUND',
      'USER_NOT_FOUND',
    ]

    expect(Object.keys(RPC_ERROR_MESSAGES).sort()).toEqual([...expectedTokens].sort())

    for (const [token, message] of Object.entries(RPC_ERROR_MESSAGES)) {
      expect(getRpcErrorToken({ message: token })).toBe(token)
      expect(getRpcErrorToken(new Error(`RPC falló: ${token}`))).toBe(token)
      expect(isRpcError({ message: `detalle ${token}` }, token)).toBe(true)
      expect(translateRpcError({ message: token })).toBe(message)
    }
  })

  it('devuelve el fallback y nunca el mensaje crudo para errores desconocidos', () => {
    const rawError = { message: 'permission denied for function create_room', code: '42501' }
    expect(getRpcErrorToken(rawError)).toBeNull()
    expect(isRpcError(rawError, 'NOT_HOST')).toBe(false)
    expect(translateRpcError(rawError)).toBe(
      'Ha ocurrido un error inesperado. Inténtalo de nuevo.',
    )
    expect(translateRpcError(new Error('boom'), 'No se pudo completar la acción.')).toBe(
      'No se pudo completar la acción.',
    )
  })

  it('no lanza con valores inesperados', () => {
    expect(getRpcErrorToken(null)).toBeNull()
    expect(getRpcErrorToken(undefined)).toBeNull()
    expect(getRpcErrorToken(42)).toBeNull()
    expect(getRpcErrorToken({})).toBeNull()
    expect(getRpcErrorToken({ message: 123 })).toBeNull()
    expect(getRpcErrorToken({ message: '' })).toBeNull()

    const throwingError = {}
    Object.defineProperty(throwingError, 'message', {
      get() {
        throw new Error('getter roto')
      },
    })
    expect(getRpcErrorToken(throwingError)).toBeNull()
    expect(translateRpcError(throwingError)).toBe(
      'Ha ocurrido un error inesperado. Inténtalo de nuevo.',
    )
  })
})

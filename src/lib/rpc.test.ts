import { describe, expect, it } from 'vitest'
import { expectRpcData } from './rpc'

describe('expectRpcData', () => {
  it('devuelve los datos cuando la RPC va bien', async () => {
    const data = await expectRpcData(Promise.resolve({ data: { id: 'ok' }, error: null }), 'ERROR')
    expect(data).toEqual({ id: 'ok' })
  })

  it('relanza el error del servidor si existe', async () => {
    const serverError = { message: 'NOT_MEMBER' }
    await expect(
      expectRpcData(Promise.resolve({ data: null, error: serverError }), 'ERROR'),
    ).rejects.toBe(serverError)
  })

  it('lanza missingToken si data es null', async () => {
    await expect(
      expectRpcData(Promise.resolve({ data: null, error: null }), 'INVALID_STATE'),
    ).rejects.toThrow('INVALID_STATE')
  })
})

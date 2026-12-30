import { beforeEach, describe, expect, it, vi } from 'vitest'
import { acceptTerms, deleteMyAccount, exportMyData, updateMyProfile } from './accountApi'

const { rpcMock } = vi.hoisted(() => ({ rpcMock: vi.fn() }))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: rpcMock,
  },
}))

describe('exportMyData', () => {
  beforeEach(() => {
    rpcMock.mockReset()
  })

  it('devuelve los datos de la RPC', async () => {
    rpcMock.mockResolvedValue({ data: { profile: { id: 'user-1' } }, error: null })

    await expect(exportMyData()).resolves.toEqual({ profile: { id: 'user-1' } })
    expect(rpcMock).toHaveBeenCalledWith('export_my_data')
  })

  it('lanza un error en español si la RPC falla', async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: 'boom' } })

    await expect(exportMyData()).rejects.toThrow('No se pudieron obtener tus datos.')
  })

  it('lanza un error si la RPC no devuelve datos', async () => {
    rpcMock.mockResolvedValue({ data: null, error: null })

    await expect(exportMyData()).rejects.toThrow('No se pudieron obtener tus datos.')
  })
})

describe('deleteMyAccount', () => {
  beforeEach(() => {
    rpcMock.mockReset()
  })

  it('llama a la RPC de baja de cuenta', async () => {
    rpcMock.mockResolvedValue({ data: null, error: null })

    await expect(deleteMyAccount()).resolves.toBeUndefined()
    expect(rpcMock).toHaveBeenCalledWith('delete_my_account')
  })

  it('lanza un error en español si la RPC falla', async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: 'boom' } })

    await expect(deleteMyAccount()).rejects.toThrow('No se pudo eliminar la cuenta.')
  })

  it('conserva los errores de negocio conocidos para traducirlos en la UI', async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: 'HOSTED_ROOMS_REMAIN' } })

    await expect(deleteMyAccount()).rejects.toThrow('HOSTED_ROOMS_REMAIN')
  })
})

describe('updateMyProfile', () => {
  beforeEach(() => {
    rpcMock.mockReset()
  })

  it('envía el nuevo nombre visible a la RPC', async () => {
    rpcMock.mockResolvedValue({ data: null, error: null })

    await expect(updateMyProfile('Ana Editada')).resolves.toBeUndefined()
    expect(rpcMock).toHaveBeenCalledWith('update_my_profile', { p_display_name: 'Ana Editada' })
  })

  it('lanza un error en español si la RPC falla', async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: 'INVALID_DISPLAY_NAME' } })

    await expect(updateMyProfile('')).rejects.toThrow('No se pudo actualizar el perfil.')
  })
})

describe('acceptTerms', () => {
  beforeEach(() => {
    rpcMock.mockReset()
  })

  it('envía la versión aceptada a la RPC', async () => {
    rpcMock.mockResolvedValue({ data: null, error: null })

    await expect(acceptTerms('2026-12-29')).resolves.toBeUndefined()
    expect(rpcMock).toHaveBeenCalledWith('accept_terms', { p_version: '2026-12-29' })
  })

  it('lanza un error en español si la RPC falla', async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: 'INVALID_TERMS_VERSION' } })

    await expect(acceptTerms('versión 1')).rejects.toThrow('No se pudieron guardar los términos.')
  })
})

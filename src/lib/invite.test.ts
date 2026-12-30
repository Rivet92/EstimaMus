import { afterEach, describe, expect, it, vi } from 'vitest'
import { copyTextToClipboard, getRoomInviteUrl, shareInviteLink } from './invite'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('invite', () => {
  it('construye la URL de invitación a partir del origen actual', () => {
    vi.stubGlobal('window', { location: { origin: 'https://estimamus.example' } })
    expect(getRoomInviteUrl('ABCD2345')).toBe('https://estimamus.example/sala/ABCD2345')
  })

  it('copia al portapapeles usando navigator.clipboard.writeText', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })

    await copyTextToClipboard('hola')
    expect(writeText).toHaveBeenCalledWith('hola')
  })

  it('lanza un error si el portapapeles no está disponible', async () => {
    vi.stubGlobal('navigator', {})
    await expect(copyTextToClipboard('hola')).rejects.toThrow(
      'Tu navegador no permite copiar al portapapeles automáticamente.',
    )
  })
})

describe('shareInviteLink', () => {
  it('usa navigator.share cuando está disponible', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { share })

    await expect(shareInviteLink('https://x/sala/ABCD2345', 'Sala')).resolves.toBe('shared')
    expect(share).toHaveBeenCalledWith({
      title: 'EstimaMus · Sala',
      text: 'Únete a la sala «Sala» en EstimaMus para estimar en equipo.',
      url: 'https://x/sala/ABCD2345',
    })
  })

  it('no copia nada si el usuario cancela el diálogo nativo', async () => {
    const writeText = vi.fn()
    const share = vi.fn().mockRejectedValue(new DOMException('cancelado', 'AbortError'))
    vi.stubGlobal('navigator', { share, clipboard: { writeText } })

    await expect(shareInviteLink('https://x/sala/ABCD2345', 'Sala')).resolves.toBe('cancelled')
    expect(writeText).not.toHaveBeenCalled()
  })

  it('cae al portapapeles si no hay share o falla', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    const share = vi.fn().mockRejectedValue(new Error('no permitido'))
    vi.stubGlobal('navigator', { share, clipboard: { writeText } })

    await expect(shareInviteLink('https://x/sala/ABCD2345', 'Sala')).resolves.toBe('copied')
    expect(writeText).toHaveBeenCalledWith('https://x/sala/ABCD2345')
  })
})

/** Construye la URL pública de invitación a una sala. */
export function getRoomInviteUrl(code: string): string {
  return `${window.location.origin}/sala/${code}`
}

/**
 * Copia texto al portapapeles.
 * Lanza un error en español si el navegador no ofrece la API de portapapeles.
 */
export async function copyTextToClipboard(text: string): Promise<void> {
  if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
    throw new Error('Tu navegador no permite copiar al portapapeles automáticamente.')
  }

  await navigator.clipboard.writeText(text)
}

export type ShareInviteResult = 'shared' | 'copied' | 'cancelled'

/**
 * Comparte el enlace de invitación con la hoja nativa del sistema cuando está
 * disponible; si no, copia al portapapeles. Un cancelación del usuario no cae
 * al portapapeles.
 */
export async function shareInviteLink(url: string, roomName: string): Promise<ShareInviteResult> {
  const share = typeof navigator !== 'undefined' ? navigator.share : undefined
  if (typeof share === 'function') {
    try {
      await share.call(navigator, {
        title: `EstimaMus · ${roomName}`,
        text: `Únete a la sala «${roomName}» en EstimaMus para estimar en equipo.`,
        url,
      })
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return 'cancelled'
      }
      // Si el navegador rechaza compartir, se intenta copiar como alternativa.
    }
  }

  await copyTextToClipboard(url)
  return 'copied'
}

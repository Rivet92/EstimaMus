import { useEffect, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useRoomStore } from '../roomStore'

const CONNECTION_LOST_DELAY_MS = 1200

/**
 * Modal bloqueante de carga cuando se pierde la conexión tras haber estado en vivo.
 * Espera un breve margen para no parpadear en microcortes o en la conexión inicial.
 */
export function RoomConnectionModal() {
  const connectionStatus = useRoomStore((state) => state.connectionStatus)
  const hasBeenLiveRef = useRef(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (connectionStatus === 'live') {
      hasBeenLiveRef.current = true
      const hideTimer = window.setTimeout(() => setVisible(false), 0)
      return () => window.clearTimeout(hideTimer)
    }
    if (!hasBeenLiveRef.current) return

    const showTimer = window.setTimeout(() => setVisible(true), CONNECTION_LOST_DELAY_MS)
    return () => window.clearTimeout(showTimer)
  }, [connectionStatus])

  if (!visible || connectionStatus === 'live') return null

  return (
    <AlertDialog open onOpenChange={() => undefined}>
      <AlertDialogContent
        className="items-center gap-3 text-center sm:max-w-sm"
        overlayClassName="bg-[var(--overlay)] backdrop-blur-sm"
      >
        <Loader2 aria-hidden="true" className="size-8 animate-spin text-gold-dark" />
        <AlertDialogTitle className="text-center font-display text-lg font-semibold text-ink">
          Sin conexión
        </AlertDialogTitle>
        <AlertDialogDescription className="text-center text-sm text-ink-soft">
          Se ha perdido la conexión. Reconectando…
        </AlertDialogDescription>
      </AlertDialogContent>
    </AlertDialog>
  )
}

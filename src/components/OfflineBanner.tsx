import { useEffect, useState } from 'react'
import { WifiOff } from 'lucide-react'

function getInitialOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine
}

/** Aviso discreto cuando el navegador pierde la conexión. */
export function OfflineBanner() {
  const [online, setOnline] = useState(getInitialOnline)

  useEffect(() => {
    const handleOnline = () => setOnline(true)
    const handleOffline = () => setOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  if (online) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-center gap-2 border-t border-gold-dark/20 bg-gold-pale px-4 py-2 text-sm font-medium text-ink shadow-lg"
    >
      <WifiOff aria-hidden="true" className="size-4 shrink-0" />
      Sin conexión. Puedes seguir viendo la app, pero los cambios no se guardarán hasta que
      vuelvas a estar en línea.
    </div>
  )
}

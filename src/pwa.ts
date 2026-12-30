import { toast } from 'sonner'
import { registerSW } from 'virtual:pwa-register'

/**
 * Registra el service worker de la PWA. En modo `prompt`, las actualizaciones
 * no recargan la página automáticamente: se avisa con un toast accionable para
 * no interrumpir una votación en curso.
 */
export function registerServiceWorker(): void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      toast('Hay una nueva versión de EstimaMus disponible.', {
        id: 'pwa-update',
        duration: Number.POSITIVE_INFINITY,
        action: {
          label: 'Recargar',
          onClick: () => {
            void updateSW(true)
          },
        },
      })
    },
  })
}

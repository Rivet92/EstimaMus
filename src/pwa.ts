import { toast } from 'sonner'

const SW_IDLE_TIMEOUT_MS = 3000

/**
 * Registra el service worker de la PWA. En modo `prompt`, las actualizaciones
 * no recargan la página automáticamente: se avisa con un toast accionable para
 * no interrumpir una votación en curso.
 */
async function registerServiceWorker(): Promise<void> {
  const { registerSW } = await import('virtual:pwa-register')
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

/**
 * Deja el registro de la PWA fuera de la ruta crítica: espera a que termine la
 * carga de la página y a un hueco libre del navegador para descargar el precache.
 */
export function scheduleServiceWorkerRegistration(): void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return
  if (!('serviceWorker' in navigator)) return

  const start = () => {
    const run = () => {
      void registerServiceWorker().catch(() => {
        // Si falla la carga del módulo de la PWA, la app sigue funcionando online.
      })
    }

    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(run, { timeout: SW_IDLE_TIMEOUT_MS })
      return
    }

    window.setTimeout(run, 1)
  }

  if (document.readyState === 'complete') {
    start()
    return
  }

  window.addEventListener('load', start, { once: true })
}

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router'
import App from '@/App'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AppearanceProvider } from '@/features/appearance/AppearanceProvider'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { reportError } from '@/lib/errorReporting'
import { queryClient } from '@/lib/queryClient'
import { scheduleServiceWorkerRegistration } from '@/pwa'
import '@/index.css'

window.addEventListener('error', (event) => {
  reportError(event.error ?? event.message, { source: 'window.error' })
})

window.addEventListener('unhandledrejection', (event) => {
  reportError(event.reason, { source: 'unhandledrejection' })
})

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('No se encontró el elemento raíz de la aplicación.')
}

createRoot(rootElement).render(
  <StrictMode>
    <AppearanceProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <TooltipProvider delayDuration={200}>
              <ErrorBoundary>
                <App />
              </ErrorBoundary>
            </TooltipProvider>
            <Toaster position="top-center" />
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </AppearanceProvider>
  </StrictMode>,
)

scheduleServiceWorkerRegistration()

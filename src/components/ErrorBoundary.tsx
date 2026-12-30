import { Component, type ErrorInfo, type ReactNode } from 'react'
import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { reportError } from '@/lib/errorReporting'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

/** Captura errores de render y muestra un fallback en español sin depender del router. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    reportError(error, { component: 'ErrorBoundary', componentStack: info.componentStack })
  }

  override render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <main className="bg-parchment-texture flex min-h-screen w-full flex-col items-center justify-center gap-5 px-4 py-12 text-center">
        <div
          role="alert"
          className="flex w-full max-w-lg flex-col items-center gap-4 rounded-2xl border border-destructive/25 bg-destructive/5 px-5 py-10"
        >
          <span
            aria-hidden="true"
            className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive"
          >
            <RefreshCw className="size-5" />
          </span>
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-2xl font-semibold text-ink">
              Algo ha fallado en la aplicación
            </h1>
            <p className="max-w-md text-sm text-ink-soft">
              Se ha producido un error inesperado. Puedes recargar la página o volver a la portada.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5">
            <Button type="button" className="h-10" onClick={() => window.location.reload()}>
              <RefreshCw aria-hidden="true" />
              Recargar página
            </Button>
            <Button asChild variant="outline" className="h-10 bg-card">
              <a href="/">Ir a la portada</a>
            </Button>
          </div>
        </div>
      </main>
    )
  }
}

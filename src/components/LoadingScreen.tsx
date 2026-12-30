import { Loader2 } from 'lucide-react'
import { Brand } from '@/components/Brand'

interface LoadingScreenProps {
  message?: string
}

/** Pantalla de carga a página completa con la marca de EstimaMus. */
export function LoadingScreen({ message = 'Cargando…' }: LoadingScreenProps) {
  return (
    <main
      role="status"
      aria-live="polite"
      className="flex min-h-screen w-full flex-col items-center justify-center gap-5 overflow-x-hidden px-4 text-center"
    >
      <Brand size="lg" />
      <p className="flex items-center gap-2 text-sm text-ink-soft">
        <Loader2 aria-hidden="true" className="size-4 animate-spin text-gold-dark" />
        <span>{message}</span>
      </p>
    </main>
  )
}

import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, SearchX } from 'lucide-react'
import { AppHeader } from '@/components/AppHeader'
import { ErrorState } from '@/components/ErrorState'
import { Button } from '@/components/ui/button'

function RoomPageShell({ children }: { children: ReactNode }) {
  return (
    <div className="bg-parchment-texture flex min-h-dvh w-full flex-col overflow-x-hidden">
      <AppHeader />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-5 px-4 py-12 text-center sm:px-6">
        {children}
      </main>
    </div>
  )
}

interface RoomErrorPageProps {
  title: string
  message: string
  onRetry?: () => void
  retrying?: boolean
  showIcon?: boolean
}

/** Página de error de sala con cabecera, reintento y vuelta a «Mis salas». */
export function RoomErrorPage({
  title,
  message,
  onRetry,
  retrying,
  showIcon,
}: RoomErrorPageProps) {
  return (
    <RoomPageShell>
      <ErrorState
        title={title}
        message={message}
        onRetry={onRetry}
        retrying={retrying}
        backTo={{ to: '/', label: 'Mis salas' }}
        showIcon={showIcon}
      />
    </RoomPageShell>
  )
}

interface RoomMessagePageProps {
  title: string
  children: ReactNode
}

/** Página informativa de sala (no encontrada / no disponible) con vuelta a «Mis salas». */
export function RoomMessagePage({ title, children }: RoomMessagePageProps) {
  return (
    <RoomPageShell>
      <span
        aria-hidden="true"
        className="flex size-14 items-center justify-center rounded-full bg-gold-pale text-gold-dark ring-1 ring-gold/50"
      >
        <SearchX className="size-6" />
      </span>
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl">{title}</h1>
        <p className="max-w-md text-ink-soft">{children}</p>
      </div>
      <Button asChild className="h-10 px-4">
        <Link to="/">
          <ArrowLeft aria-hidden="true" />
          Ir a Mis salas
        </Link>
      </Button>
    </RoomPageShell>
  )
}

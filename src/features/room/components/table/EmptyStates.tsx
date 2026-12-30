import { Loader2 } from 'lucide-react'
import { CARD_BACK_PATH, CARD_IMAGE_HEIGHT, CARD_IMAGE_WIDTH } from '@/lib/cards'

function CardBackPair() {
  return (
    <div aria-hidden="true" className="flex items-end justify-center">
      <img
        src={CARD_BACK_PATH}
        alt=""
        width={CARD_IMAGE_WIDTH}
        height={CARD_IMAGE_HEIGHT}
        loading="lazy"
        decoding="async"
        className="w-14 -rotate-6 shadow-lg sm:w-16"
      />
      <img
        src={CARD_BACK_PATH}
        alt=""
        width={CARD_IMAGE_WIDTH}
        height={CARD_IMAGE_HEIGHT}
        loading="lazy"
        decoding="async"
        className="-ml-3 w-14 rotate-6 shadow-lg sm:w-16"
      />
    </div>
  )
}

export function SyncingState() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto flex flex-col items-center gap-3 text-center"
    >
      <Loader2 aria-hidden="true" className="size-7 animate-spin text-gold-dark" />
      <p className="font-display text-lg font-semibold text-ink">Actualizando la mesa…</p>
    </div>
  )
}

export function EmptyRoomState() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 text-center">
      <CardBackPair />
      <div className="flex flex-col gap-2">
        <h2 className="font-display text-xl font-semibold break-words text-ink sm:text-2xl">
          Todavía no hay elementos
        </h2>
        <p className="text-sm text-ink-soft">
          Añade el primer elemento desde el panel para empezar a estimar.
        </p>
      </div>
    </div>
  )
}

export function ReadyState({ pendingCount, isHost }: { pendingCount: number; isHost: boolean }) {
  const pendingLabel = `${pendingCount} ${pendingCount === 1 ? 'elemento pendiente' : 'elementos pendientes'}`
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-3 text-center">
      <CardBackPair />
      <div className="flex flex-col items-center gap-2">
        <h2 className="font-display text-xl font-semibold break-words text-ink sm:text-2xl">
          Listo para la siguiente estimación
        </h2>
        <p className="text-sm font-medium text-ink-soft">{pendingLabel}</p>
        <p className="max-w-md text-sm text-ink-soft">
          {isHost
            ? 'Inicia la votación desde la lista de pendientes.'
            : 'El anfitrión iniciará la votación cuando el equipo esté listo.'}
        </p>
      </div>
    </div>
  )
}

export function NoPendingState() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-3 text-center">
      <h2 className="font-display text-xl font-semibold break-words text-ink sm:text-2xl">
        No hay elementos pendientes
      </h2>
      <p className="text-sm text-ink-soft">Añade uno nuevo para seguir estimando.</p>
    </div>
  )
}

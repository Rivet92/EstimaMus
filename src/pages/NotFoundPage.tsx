import { Link } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { Brand } from '@/components/Brand'
import { GameCard } from '@/components/GameCard'
import { AppearanceMenu } from '@/features/appearance/AppearanceMenu'
import { Button } from '@/components/ui/button'
import { getDeckBySuit } from '@/lib/decks'
import type { Suit } from '@/lib/cards'
import { usePageMeta } from '@/lib/usePageMeta'

const NOT_FOUND_CARDS: readonly {
  suit: Suit
  value: string
  className: string
}[] = [
  { suit: 'espadas', value: '?', className: '-translate-x-8 -rotate-12' },
  { suit: 'copas', value: 'coffee', className: 'translate-x-8 rotate-12' },
]

/** Página 404 temática con cartas reales de la baraja. */
export function NotFoundPage() {
  usePageMeta({ title: 'Página no encontrada · EstimaMus', noindex: true })
  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-hidden">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">
        <Link to="/" className="focus-ring rounded-md" aria-label="Volver a la portada de EstimaMus">
          <Brand size="md" />
        </Link>
        <AppearanceMenu />
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-5 px-4 py-10 text-center sm:px-6">
        <div className="relative flex h-48 w-56 items-center justify-center sm:h-56 sm:w-64">
          {NOT_FOUND_CARDS.map((card) => (
            <GameCard
              key={card.value}
              deck={getDeckBySuit(card.suit).id}
              suit={card.suit}
              value={card.value}
              decoding="async"
              className={`absolute h-auto w-28 shadow-[0_18px_28px_-16px_rgb(0_0_0/0.55)] sm:w-32 ${card.className}`}
            />
          ))}
        </div>

        <p className="font-display text-5xl font-semibold tracking-tight text-gold-dark sm:text-6xl">
          404
        </p>
        <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl">
          Esta carta no está en la baraja
        </h1>
        <p className="max-w-md text-ink-soft">
          No encontramos la página que buscabas. Puede que el enlace haya cambiado o que nunca haya
          existido.
        </p>
        <Button asChild size="lg" className="mt-1 h-11 px-5 text-base">
          <Link to="/">
            <ArrowLeft aria-hidden="true" />
            Volver al inicio
          </Link>
        </Button>
      </main>
    </div>
  )
}

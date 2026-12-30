import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { Check } from 'lucide-react'
import { GameCard } from '@/components/GameCard'
import { getDeckCardAlt, type Suit } from '@/lib/cards'
import { getDeck, type DeckId, type DeckVoteValue } from '@/lib/decks'
import type { Item } from '@/lib/types'
import { cn } from '@/lib/utils'
import { useRoomStore } from '../roomStore'
import { getDraggedScrollLeft, shouldStartHandDrag } from '../handDrag'
import type { RoundVote, VotesStatus } from '../types'
import { useVoteSelection } from '../useVoteSelection'

export interface VoteHandProps {
  activeItem: Item
  deck: DeckId
  suit: Suit
  votes: RoundVote[]
  votesStatus: VotesStatus
  currentUserId: string
}

/** Mano de cartas superpuestas del mazo activo, sin fondo ni cabecera. */
export function VoteHand({
  activeItem,
  deck,
  suit,
  votes,
  votesStatus,
  currentUserId,
}: VoteHandProps) {
  const deckDefinition = getDeck(deck)
  const cardValues: readonly DeckVoteValue[] = [
    ...deckDefinition.cards.map((card) => card.value),
    ...deckDefinition.specialValues,
  ]
  const { itemId, round, isVoting, selectedValue, cardsDisabled, setVoteDraft } =
    useVoteSelection({
      activeItem,
      deck,
      votes,
      votesStatus,
      currentUserId,
    })
  const clearVoteDraft = useRoomStore((state) => state.clearVoteDraft)
  const cardsRef = useRef<HTMLDivElement>(null)
  const [containerWidth, setContainerWidth] = useState(0)
  const dragRef = useRef<{
    pointerId: number
    startX: number
    startScrollLeft: number
    dragging: boolean
  } | null>(null)
  const suppressClickRef = useRef(false)
  const [isDragging, setIsDragging] = useState(false)

  // Limpia el borrador al desmontar y al cambiar de elemento o de ronda.
  useEffect(() => {
    return () => {
      clearVoteDraft()
    }
  }, [itemId, round, clearVoteDraft])

  useEffect(() => {
    const element = cardsRef.current
    if (!element) return

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      setContainerWidth(entry ? entry.contentRect.width : element.clientWidth)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  if (!isVoting) return null

  const cardCount = cardValues.length
  const cardWidth = containerWidth > 0 && containerWidth < 640 ? 76 : 88
  // Las cartas nunca se solapan: se separan 8 px y, si no caben, hay scroll horizontal.
  const minStep = cardWidth + 8
  // Separación máxima entre cartas cuando sobra espacio: 1rem (~1em).
  const maxGap = 16
  const step =
    cardCount > 1
      ? Math.min(
          cardWidth + maxGap,
          Math.max(minStep, (Math.max(containerWidth, 0) - cardWidth) / (cardCount - 1)),
        )
      : cardWidth

  const totalCardsWidth = cardWidth + step * (cardCount - 1)
  const isScrollable = containerWidth > 0 && totalCardsWidth > containerWidth + 0.5

  function handleSelect(value: DeckVoteValue) {
    if (cardsDisabled) return
    setVoteDraft({ itemId, round, value })
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    const element = cardsRef.current
    if (!element || event.button !== 0) return
    if (!shouldStartHandDrag(event.pointerType, element.scrollWidth, element.clientWidth)) return
    suppressClickRef.current = false
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: element.scrollLeft,
      dragging: false,
    }
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const element = cardsRef.current
    const drag = dragRef.current
    if (!element || !drag || drag.pointerId !== event.pointerId) return

    if (event.clientX === drag.startX) return

    if (!drag.dragging) {
      drag.dragging = true
      setIsDragging(true)
      try {
        element.setPointerCapture(event.pointerId)
      } catch {
        // El puntero ya no está activo; el arrastre sigue sin captura.
      }
    }

    event.preventDefault()
    element.scrollLeft = getDraggedScrollLeft(
      drag.startScrollLeft,
      drag.startX,
      event.clientX,
      element.scrollWidth - element.clientWidth,
    )
  }

  function finishDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const element = cardsRef.current
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return

    if (drag.dragging) {
      suppressClickRef.current = true
      window.setTimeout(() => {
        suppressClickRef.current = false
      }, 0)
      try {
        if (element?.hasPointerCapture(event.pointerId)) {
          element.releasePointerCapture(event.pointerId)
        }
      } catch {
        // La captura ya se liberó.
      }
      setIsDragging(false)
    }

    dragRef.current = null
  }

  function handleClickCapture(event: ReactMouseEvent<HTMLDivElement>) {
    if (!suppressClickRef.current) return
    event.preventDefault()
    event.stopPropagation()
    suppressClickRef.current = false
  }

  return (
    <section
      aria-label="Mano de cartas"
      style={{ backgroundColor: 'transparent', boxShadow: 'none' }}
      className="pointer-events-none w-full max-w-full min-w-0 border-0 bg-transparent shadow-none"
    >
      <div
        ref={cardsRef}
        role="group"
        aria-label="Cartas disponibles"
        style={{ backgroundColor: 'transparent' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onClickCapture={handleClickCapture}
        onDragStart={(event) => event.preventDefault()}
        className={cn(
          'pointer-events-auto flex w-full max-w-full snap-none pointer-coarse:snap-x pointer-coarse:snap-mandatory items-end overflow-x-auto overscroll-x-contain bg-transparent pt-5 pb-2 select-none',
          isScrollable && (isDragging ? 'cursor-grabbing' : 'cursor-grab'),
        )}
      >
        {cardValues.map((value, index) => {
          const selected = selectedValue === value
          const label = getDeckCardAlt(deck, suit, value)

          return (
            <button
              key={value}
              type="button"
              disabled={cardsDisabled}
              aria-label={`Seleccionar ${label}`}
              aria-pressed={selected}
              onClick={() => handleSelect(value)}
              style={{
                width: `${cardWidth}px`,
                marginLeft: index === 0 ? 0 : `${step - cardWidth}px`,
              }}
              className={cn(
                'relative shrink-0 snap-start rounded-[4px] transition-transform duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:ring-offset-2 focus-visible:ring-offset-parchment-light',
                isDragging
                  ? 'cursor-grabbing'
                  : isScrollable
                    ? 'cursor-grab'
                    : cardsDisabled
                      ? 'cursor-default'
                      : 'cursor-pointer',
                selected
                  ? 'z-20 -translate-y-2'
                  : cardsDisabled
                    ? 'translate-y-0'
                    : 'translate-y-0 hover:-translate-y-1',
              )}
            >
              <span
                className={cn(
                  'block overflow-hidden rounded-[4px] bg-card shadow-md transition-shadow',
                  selected && 'shadow-lg',
                )}
              >
                <GameCard
                  deck={deck}
                  suit={suit}
                  value={value}
                  decorative
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="aspect-[2/3] h-auto w-full select-none"
                />
              </span>
              {selected ? (
                <span className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-gold-dark text-primary-foreground shadow ring-2 ring-parchment-light">
                  <Check aria-hidden="true" className="size-3" strokeWidth={3} />
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
    </section>
  )
}

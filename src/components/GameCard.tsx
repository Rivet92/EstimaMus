import type { CSSProperties } from 'react'
import { CircleHelp, Coffee } from 'lucide-react'
import { useAppearance } from '@/features/appearance/useAppearance'
import {
  CARD_IMAGE_HEIGHT,
  CARD_IMAGE_WIDTH,
  getCardPath,
  getCardSrcSet,
  getDeckCardAlt,
  getSuitCssVariables,
  type Suit,
} from '@/lib/cards'
import type { DeckId } from '@/lib/decks'
import { getSimpleCardContent } from '@/lib/simpleCard'
import { cn } from '@/lib/utils'

export interface GameCardProps {
  deck: DeckId
  suit: Suit
  value: string
  className?: string
  style?: CSSProperties
  decorative?: boolean
  alt?: string
  loading?: 'eager' | 'lazy'
  decoding?: 'async' | 'sync' | 'auto'
  draggable?: boolean
  /** Tamaño mostrado de la carta para elegir la variante responsiva; si se omite, usa 480w. */
  sizes?: string
  /** Fuerza el arte ilustrado aunque la preferencia global sea simplificada. */
  forceIllustrated?: boolean
}

/** Cara de carta reutilizable: arte WebP ilustrado o vista simplificada con número/icono. */
export function GameCard({
  deck,
  suit,
  value,
  className,
  style,
  decorative = false,
  alt,
  loading = 'lazy',
  decoding = 'async',
  draggable,
  sizes,
  forceIllustrated = false,
}: GameCardProps) {
  const { cardStyle } = useAppearance()
  const accessibleAlt = alt ?? getDeckCardAlt(deck, suit, value)

  if (forceIllustrated || cardStyle === 'illustrated') {
    return (
      <img
        src={getCardPath(suit, value)}
        srcSet={sizes ? getCardSrcSet(suit, value) : undefined}
        sizes={sizes}
        alt={decorative ? '' : accessibleAlt}
        aria-hidden={decorative ? true : undefined}
        width={CARD_IMAGE_WIDTH}
        height={CARD_IMAGE_HEIGHT}
        loading={loading}
        decoding={decoding}
        draggable={draggable}
        style={style}
        className={cn('aspect-[2/3]', className)}
      />
    )
  }

  const content = getSimpleCardContent(deck, value)
  const cardStyleVars = { ...getSuitCssVariables(suit), ...style }

  return (
    <div
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : accessibleAlt}
      aria-hidden={decorative ? true : undefined}
      style={cardStyleVars}
      className={cn(
        'game-card game-card--simple flex aspect-[2/3] items-center justify-center select-none',
        className,
      )}
    >
      {content.kind === 'icon' ? (
        content.icon === 'coffee' ? (
          <Coffee aria-hidden="true" className="game-card__icon" strokeWidth={2.1} />
        ) : (
          <CircleHelp aria-hidden="true" className="game-card__icon" strokeWidth={2.1} />
        )
      ) : (
        <span
          aria-hidden="true"
          className={cn('game-card__label', `game-card__label--${content.size}`)}
        >
          {content.label}
        </span>
      )}
    </div>
  )
}

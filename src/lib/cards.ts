import type { CSSProperties } from 'react'
import {
  SPECIAL_CARD_LABELS,
  SPECIAL_VOTE_VALUES,
  getDeck,
  getDeckBySuit,
  getDeckCard,
  type DeckId,
  type SpecialVoteValue,
} from '@/lib/decks'

/**
 * Contrato puro de la baraja española de EstimaMus.
 * Sin acceso a red ni dependencias del DOM: solo datos, tipos y helpers.
 * Los mazos y sus cartas viven en `src/lib/decks.ts`; aquí se conservan los
 * helpers de palos, rutas, textos alternativos y valores numéricos.
 */

export { SPECIAL_CARD_LABELS, SPECIAL_VOTE_VALUES }
export type { DeckId, SpecialVoteValue }

export const SUITS = ['oros', 'copas', 'espadas', 'bastos'] as const
export type Suit = (typeof SUITS)[number]

export const DEFAULT_SUIT: Suit = 'oros'

export function isSuit(value: string): value is Suit {
  return (SUITS as readonly string[]).includes(value)
}

export const NUMERIC_VALUES = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233] as const
export type NumericCardValue = (typeof NUMERIC_VALUES)[number]
export type NumericVoteValue = `${NumericCardValue}`

export const VOTE_VALUES = [
  '1',
  '2',
  '3',
  '5',
  '8',
  '13',
  '21',
  '34',
  '55',
  '89',
  '144',
  '233',
  '?',
  'coffee',
] as const
export type VoteValue = (typeof VOTE_VALUES)[number]

/** Las 14 claves de carta (12 numéricas + 2 especiales) en orden de baraja. */
export const CARD_VALUES: readonly VoteValue[] = VOTE_VALUES

const NUMERIC_VOTE_VALUE_SET: ReadonlySet<string> = new Set<string>(NUMERIC_VALUES.map(String))

export function isVoteValue(value: string): value is VoteValue {
  return (VOTE_VALUES as readonly string[]).includes(value)
}

export function isNumericVoteValue(value: string): value is NumericVoteValue {
  return NUMERIC_VOTE_VALUE_SET.has(value)
}

export function isSpecialVoteValue(value: string): value is SpecialVoteValue {
  return (SPECIAL_VOTE_VALUES as readonly string[]).includes(value)
}

/** Equivalencia tipada entre clave de voto numérica y su valor de carta. */
export const NUMERIC_VALUE_BY_VOTE = {
  '1': 1,
  '2': 2,
  '3': 3,
  '5': 5,
  '8': 8,
  '13': 13,
  '21': 21,
  '34': 34,
  '55': 55,
  '89': 89,
  '144': 144,
  '233': 233,
} as const satisfies Record<NumericVoteValue, NumericCardValue>

/** Figuras de la baraja. Los valores 1, 2, 3, 5 y 8 no tienen figura. */
export const FIGURE_BY_VALUE = {
  13: 'Sota',
  21: 'Caballo',
  34: 'Reina',
  55: 'Rey',
  89: 'Emperador',
  144: 'Emperatriz',
  233: 'Gran Monarca',
} as const satisfies Partial<Record<NumericCardValue, string>>

export type FigureCardValue = keyof typeof FIGURE_BY_VALUE

export function getFigure(value: NumericCardValue): string | null {
  return FIGURE_BY_VALUE[value as FigureCardValue] ?? null
}

export function getVoteLabel(value: VoteValue): string {
  return isNumericVoteValue(value) ? value : SPECIAL_CARD_LABELS[value]
}

export const SPECIAL_CARD_FILE_STEMS: Record<SpecialVoteValue, string> = {
  '?': 'interrogante',
  coffee: 'pausa_cafe',
}

function normaliseCardStem(value: string, deckId?: DeckId): string {
  if (deckId) {
    const card = getDeckCard(deckId, value)
    if (card) return card.cardStem
  }
  if (isSpecialVoteValue(value)) return SPECIAL_CARD_FILE_STEMS[value]
  if (/^\d+$/.test(value)) return value.padStart(3, '0')
  return value.toLowerCase()
}

export function getCardFileName(suit: Suit, value: string, extension = 'webp'): string {
  const normalisedExtension = extension.replace(/^\./, '')
  const stem = normaliseCardStem(value)
  return `${suit}_${stem}.${normalisedExtension}`
}

export function getDeckCardFileName(
  deckId: DeckId,
  value: string,
  extension = 'webp',
): string {
  const normalisedExtension = extension.replace(/^\./, '')
  const stem = normaliseCardStem(value, deckId)
  return `${getDeck(deckId).suit}_${stem}.${normalisedExtension}`
}

export const CARD_ASSET_BASE_PATH = '/cartas/webp'

export function getCardPath(suit: Suit, value: string): string {
  return `${CARD_ASSET_BASE_PATH}/${getCardFileName(suit, value)}`
}

export function getDeckCardPath(deckId: DeckId, value: string): string {
  return `${CARD_ASSET_BASE_PATH}/${getDeckCardFileName(deckId, value)}`
}

function getSpecialCardAlt(suit: Suit, value: string): string | null {
  if (value === '?') return `Carta ? de ${suit}`
  if (value === 'coffee') return `Carta de pausa para el café de ${suit}`
  return null
}

/** Texto alternativo de una carta concreta de un mazo. */
export function getDeckCardAlt(deckId: DeckId, suit: Suit, value: string): string {
  const card = getDeckCard(deckId, value)
  if (card) {
    if (getDeck(deckId).kind === 'ordinal') {
      return `Carta ${card.label} de ${suit}: camiseta talla ${card.label}`
    }
    return card.figure
      ? `Carta ${card.label} de ${suit}: ${card.figure}`
      : `Carta ${card.label} de ${suit}`
  }

  return getSpecialCardAlt(suit, value) ?? `Carta ${value} de ${suit}`
}

/** Texto alternativo para una carta del mazo asociado al palo indicado. */
export function getCardAlt(suit: Suit, value: string): string {
  const deck = getDeckBySuit(suit)
  if (getDeckCard(deck.id, value)) {
    return getDeckCardAlt(deck.id, suit, value)
  }

  return getSpecialCardAlt(suit, value) ?? `Carta ${value} de ${suit}`
}

export const CARD_IMAGE_WIDTH = 480
export const CARD_IMAGE_HEIGHT = 720
export const CARD_IMAGE_WIDTHS = [256, 384, 480] as const
export type CardImageWidth = (typeof CARD_IMAGE_WIDTHS)[number]

/** Ruta de una variante responsiva concreta de la carta. */
export function getCardVariantPath(suit: Suit, value: string, width: CardImageWidth): string {
  const fileName = getCardFileName(suit, value)
  if (width === CARD_IMAGE_WIDTH) {
    return `${CARD_ASSET_BASE_PATH}/${fileName}`
  }
  const stem = fileName.slice(0, -'.webp'.length)
  return `${CARD_ASSET_BASE_PATH}/${stem}-${width}.webp`
}

/** `srcset` con las variantes de 256, 384 y 480 px de ancho. */
export function getCardSrcSet(suit: Suit, value: string): string {
  return CARD_IMAGE_WIDTHS.map(
    (width) => `${getCardVariantPath(suit, value, width)} ${width}w`,
  ).join(', ')
}

export const CARD_BACK_FILE_NAME = 'dorso_comun.webp'
export const CARD_BACK_PATH = `${CARD_ASSET_BASE_PATH}/${CARD_BACK_FILE_NAME}`
export const CARD_BACK_ALT = 'Dorso de carta'

/** Paleta base de la identidad de EstimaMus. */
export const PALETTE = {
  ink: '#2a1a13',
  inkSoft: '#4a3022',
  parchment: '#f3e4c4',
  parchmentLight: '#f8eed6',
  cream: '#f7eed7',
  gold: '#d9a441',
  goldDark: '#96651f',
  goldLight: '#f4d488',
  goldPale: '#f8e6b6',
} as const

export interface SuitTheme {
  label: string
  main: string
  light: string
  bg: string
  bgDark: string
}

export const SUIT_THEME: Record<Suit, SuitTheme> = {
  oros: {
    label: 'Oros',
    main: '#a8232a',
    light: '#d45448',
    bg: '#7b1b1f',
    bgDark: '#551216',
  },
  copas: {
    label: 'Copas',
    main: '#a3264a',
    light: '#c94a6b',
    bg: '#44214f',
    bgDark: '#2c1436',
  },
  espadas: {
    label: 'Espadas',
    main: '#223f74',
    light: '#4268a4',
    bg: '#1b3159',
    bgDark: '#12213f',
  },
  bastos: {
    label: 'Bastos',
    main: '#4f7038',
    light: '#86a15c',
    bg: '#24452f',
    bgDark: '#173020',
  },
}

export type SuitCssVariables = CSSProperties & {
  '--suit-main': string
  '--suit-light': string
  '--suit-bg': string
  '--suit-bg-dark': string
}

/** Variables CSS del palo listas para usar en el `style` de un contenedor. */
export function getSuitCssVariables(suit: Suit): SuitCssVariables {
  const theme = SUIT_THEME[suit]
  return {
    '--suit-main': theme.main,
    '--suit-light': theme.light,
    '--suit-bg': theme.bg,
    '--suit-bg-dark': theme.bgDark,
  }
}

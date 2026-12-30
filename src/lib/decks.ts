import type { Suit } from '@/lib/cards'

/**
 * Fuente única de verdad de los mazos de estimación de EstimaMus.
 * Sin acceso a red ni dependencias del DOM: solo datos, tipos y helpers puros.
 */

export const DECK_IDS = ['fibonacci', 'fibonacci_modified', 'powers_of_two', 'tshirt'] as const
export type DeckId = (typeof DECK_IDS)[number]

/** Clave de voto o estimación de cualquiera de los mazos (o especial). */
export type DeckVoteValue = string

export function isDeckId(value: string): value is DeckId {
  return (DECK_IDS as readonly string[]).includes(value)
}

export const SPECIAL_VOTE_VALUES = ['?', 'coffee'] as const
export type SpecialVoteValue = (typeof SPECIAL_VOTE_VALUES)[number]

export const SPECIAL_CARD_LABELS: Record<SpecialVoteValue, string> = {
  '?': 'No lo sé',
  coffee: 'Pausa para el café',
}

export interface DeckCard {
  /** Clave guardada en `votes.value`/`items.final_value` (`'13'`, `'xs'`, etc.). */
  readonly value: string
  /** Etiqueta visible en la interfaz (`'13'`, `'XS'`, etc.). */
  readonly label: string
  /** Parte del nombre de archivo sin palo ni extensión (`'013'`, `'xs'`, etc.). */
  readonly cardStem: string
  /** Valor numérico de la carta; solo está presente en mazos numéricos. */
  readonly numericValue?: number
  /** Posición 1-based dentro del mazo. */
  readonly order: number
  /** Nombre de la figura de la corte, si la carta la tiene. */
  readonly figure?: string
}

export interface DeckDefinition {
  readonly id: DeckId
  readonly suit: Suit
  readonly label: string
  /** Frase corta en español para el selector de sala. */
  readonly description: string
  readonly kind: 'numeric' | 'ordinal'
  /** Solo valores de estimación, en orden; no incluye especiales. */
  readonly cards: readonly DeckCard[]
  readonly specialValues: readonly SpecialVoteValue[]
  /** Clave de la carta que se muestra como miniatura del mazo. */
  readonly previewCard: string
}

interface NumericCardSpec {
  readonly value: number
  readonly figure?: string
}

function buildNumericCards(specs: readonly NumericCardSpec[]): readonly DeckCard[] {
  return specs.map((spec, index) => {
    const value = String(spec.value)
    return {
      value,
      label: value,
      cardStem: value.padStart(3, '0'),
      numericValue: spec.value,
      order: index + 1,
      ...(spec.figure ? { figure: spec.figure } : {}),
    }
  })
}

const TSHIRT_SIZES = [
  { value: 'xs', label: 'XS' },
  { value: 's', label: 'S' },
  { value: 'm', label: 'M' },
  { value: 'l', label: 'L' },
  { value: 'xl', label: 'XL' },
  { value: 'xxl', label: 'XXL' },
  { value: 'xxxl', label: 'XXXL' },
] as const

const TSHIRT_CARDS: readonly DeckCard[] = TSHIRT_SIZES.map((size, index) => ({
  value: size.value,
  label: size.label,
  cardStem: size.value,
  order: index + 1,
}))

export const DECKS: Record<DeckId, DeckDefinition> = {
  fibonacci: {
    id: 'fibonacci',
    suit: 'oros',
    label: 'Fibonacci clásica',
    description: 'Escala áurea clásica para estimar historias.',
    kind: 'numeric',
    cards: buildNumericCards([
      { value: 1 },
      { value: 2 },
      { value: 3 },
      { value: 5 },
      { value: 8 },
      { value: 13, figure: 'Sota' },
      { value: 21, figure: 'Caballo' },
      { value: 34, figure: 'Reina' },
      { value: 55, figure: 'Rey' },
      { value: 89, figure: 'Emperador' },
      { value: 144, figure: 'Emperatriz' },
      { value: 233, figure: 'Gran Monarca' },
    ]),
    specialValues: SPECIAL_VOTE_VALUES,
    previewCard: '13',
  },
  fibonacci_modified: {
    id: 'fibonacci_modified',
    suit: 'copas',
    label: 'Fibonacci modificada',
    description: 'Fibonacci con saltos más amplios en los valores altos.',
    kind: 'numeric',
    cards: buildNumericCards([
      { value: 1 },
      { value: 2 },
      { value: 3 },
      { value: 5 },
      { value: 8 },
      { value: 13, figure: 'Sota' },
      { value: 20, figure: 'Caballo' },
      { value: 40, figure: 'Reina' },
      { value: 100, figure: 'Rey' },
    ]),
    specialValues: SPECIAL_VOTE_VALUES,
    previewCard: '20',
  },
  powers_of_two: {
    id: 'powers_of_two',
    suit: 'espadas',
    label: 'Potencias de dos',
    description: 'Duplica la estimación en cada paso.',
    kind: 'numeric',
    cards: buildNumericCards([
      { value: 1 },
      { value: 2 },
      { value: 4 },
      { value: 8 },
      { value: 16, figure: 'Sota' },
      { value: 32, figure: 'Caballo' },
      { value: 64, figure: 'Reina' },
      { value: 128, figure: 'Rey' },
      { value: 256, figure: 'Emperador' },
    ]),
    specialValues: SPECIAL_VOTE_VALUES,
    previewCard: '256',
  },
  tshirt: {
    id: 'tshirt',
    suit: 'bastos',
    label: 'Tallas de camiseta',
    description: 'Tallas de camiseta para ordenar el esfuerzo sin números.',
    kind: 'ordinal',
    cards: TSHIRT_CARDS,
    specialValues: SPECIAL_VOTE_VALUES,
    previewCard: 'xl',
  },
}

const DECK_BY_SUIT: Record<Suit, DeckId> = {
  oros: 'fibonacci',
  copas: 'fibonacci_modified',
  espadas: 'powers_of_two',
  bastos: 'tshirt',
}

export function getDeck(deckId: DeckId): DeckDefinition {
  return DECKS[deckId]
}

/** Devuelve el mazo asociado a un palo para salas nuevas (mapeo biyectivo). */
export function getDeckBySuit(suit: Suit): DeckDefinition {
  return DECKS[DECK_BY_SUIT[suit]]
}

export function getDeckCard(deckId: DeckId, value: string): DeckCard | undefined {
  return DECKS[deckId].cards.find((card) => card.value === value)
}

/** Valida solo cartas de estimación del mazo, sin especiales. */
export function isDeckEstimateValue(deckId: DeckId, value: string): boolean {
  return getDeckCard(deckId, value) !== undefined
}

/** Valida cualquier voto admitido en el mazo: cartas de estimación o especiales. */
export function isDeckVoteValue(deckId: DeckId, value: string): boolean {
  return (
    isDeckEstimateValue(deckId, value) ||
    (SPECIAL_VOTE_VALUES as readonly string[]).includes(value)
  )
}

/**
 * Etiqueta visible de un voto del mazo. Las especiales usan
 * `SPECIAL_CARD_LABELS`; si el valor no pertenece al mazo se devuelve tal cual.
 */
export function getDeckVoteLabel(deckId: DeckId, value: string): string {
  const card = getDeckCard(deckId, value)
  if (card) return card.label
  if ((SPECIAL_VOTE_VALUES as readonly string[]).includes(value)) {
    return SPECIAL_CARD_LABELS[value as SpecialVoteValue]
  }
  return value
}

/** Claves de las cartas de estimación del mazo en orden (sin especiales). */
export function getDeckValues(deckId: DeckId): readonly string[] {
  return DECKS[deckId].cards.map((card) => card.value)
}

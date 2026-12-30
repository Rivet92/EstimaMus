import {
  NUMERIC_VALUES,
  NUMERIC_VALUE_BY_VOTE,
  isNumericVoteValue,
  type NumericCardValue,
  type VoteValue,
} from '@/lib/cards'
import { DECKS, getDeckCard, type DeckCard, type DeckId } from '@/lib/decks'

export interface VoteStats {
  numericCount: number
  /** Media exacta de los votos numéricos; `null` si no hay ninguno. */
  mean: number | null
  /** Mediana (media de los dos centrales si hay par); `null` si no hay votos numéricos. */
  median: number | null
  min: NumericCardValue | null
  max: NumericCardValue | null
  /** Votos `'?'`. */
  unknownCount: number
  /** Votos `'coffee'`. */
  coffeeCount: number
  unanimousConsensus: boolean
  /** Carta numérica más cercana a la mediana; `null` sin votos numéricos. */
  suggestion: NumericCardValue | null
}

export type NumericDeckId = Exclude<DeckId, 'tshirt'>

export interface NumericDeckVoteStats {
  kind: 'numeric'
  deck: NumericDeckId
  numericCount: number
  mean: number | null
  median: number | null
  min: DeckCard | null
  max: DeckCard | null
  unknownCount: number
  coffeeCount: number
  unanimousConsensus: boolean
  suggestion: DeckCard | null
}

export interface OrdinalDistributionEntry {
  card: DeckCard
  count: number
}

export interface OrdinalDeckVoteStats {
  kind: 'ordinal'
  deck: 'tshirt'
  sizeCount: number
  distribution: readonly OrdinalDistributionEntry[]
  modeValues: readonly DeckCard[]
  medianRank: number | null
  medianLabel: string | null
  min: DeckCard | null
  max: DeckCard | null
  unknownCount: number
  coffeeCount: number
  unanimousConsensus: boolean
  suggestion: DeckCard | null
}

export type DeckVoteStats = NumericDeckVoteStats | OrdinalDeckVoteStats

/**
 * Devuelve el valor de la baraja numérica más cercano a `target`.
 * En caso de empate gana siempre el valor menor.
 * @throws RangeError si `target` no es un número finito.
 */
export function nearestDeckValue(target: number): NumericCardValue {
  if (!Number.isFinite(target)) {
    throw new RangeError('El valor objetivo debe ser un número finito.')
  }

  let closest: NumericCardValue = NUMERIC_VALUES[0]
  let closestDistance = Math.abs(target - closest)

  for (const value of NUMERIC_VALUES) {
    const distance = Math.abs(target - value)
    if (distance < closestDistance) {
      closest = value
      closestDistance = distance
    }
  }

  return closest
}

/**
 * Calcula las estadísticas de una ronda de votos.
 * Las métricas numéricas usan solo votos numéricos; `'?'` y `'coffee'` se
 * contabilizan aparte y nunca influyen en media, mediana, extremos,
 * sugerencia ni consenso.
 */
export function computeVoteStats(values: readonly VoteValue[]): VoteStats {
  const numericCards: NumericCardValue[] = []
  let unknownCount = 0
  let coffeeCount = 0

  for (const value of values) {
    if (isNumericVoteValue(value)) {
      numericCards.push(NUMERIC_VALUE_BY_VOTE[value])
    } else if (value === '?') {
      unknownCount += 1
    } else {
      coffeeCount += 1
    }
  }

  const numericCount = numericCards.length
  const sorted = [...numericCards].sort((a, b) => a - b)

  const min = sorted[0] ?? null
  const max = sorted[numericCount - 1] ?? null
  const mean = numericCount > 0 ? numericCards.reduce((sum, value) => sum + value, 0) / numericCount : null

  let median: number | null = null
  if (numericCount > 0) {
    const middle = Math.floor(numericCount / 2)
    if (numericCount % 2 === 1) {
      median = sorted[middle] ?? null
    } else {
      const lower = sorted[middle - 1]
      const upper = sorted[middle]
      median = lower !== undefined && upper !== undefined ? (lower + upper) / 2 : null
    }
  }

  const unanimousConsensus =
    numericCount > 0 && numericCount === values.length && min !== null && min === max

  return {
    numericCount,
    mean,
    median,
    min,
    max,
    unknownCount,
    coffeeCount,
    unanimousConsensus,
    suggestion: median === null ? null : nearestDeckValue(median),
  }
}

function getNumericValue(card: DeckCard): number {
  return card.numericValue ?? Number(card.value)
}

function nearestNumericCard(
  cards: readonly DeckCard[],
  target: number,
): DeckCard | null {
  const first = cards[0]
  if (!first || !Number.isFinite(target)) return null

  let closest = first
  let closestValue = getNumericValue(first)
  let closestDistance = Math.abs(target - closestValue)

  for (const card of cards) {
    const value = getNumericValue(card)
    const distance = Math.abs(target - value)
    if (distance < closestDistance || (distance === closestDistance && value < closestValue)) {
      closest = card
      closestValue = value
      closestDistance = distance
    }
  }

  return closest
}

function computeNumericDeckStats(
  deckId: NumericDeckId,
  values: readonly string[],
): NumericDeckVoteStats {
  const deck = DECKS[deckId]
  const numericCards: DeckCard[] = []
  let unknownCount = 0
  let coffeeCount = 0

  for (const value of values) {
    if (value === '?') {
      unknownCount += 1
      continue
    }
    if (value === 'coffee') {
      coffeeCount += 1
      continue
    }
    const card = getDeckCard(deckId, value)
    if (card) numericCards.push(card)
  }

  const sorted = [...numericCards].sort(
    (a, b) => getNumericValue(a) - getNumericValue(b),
  )
  const numericCount = sorted.length
  const min = sorted[0] ?? null
  const max = sorted[numericCount - 1] ?? null
  const mean =
    numericCount > 0
      ? sorted.reduce((sum, card) => sum + getNumericValue(card), 0) / numericCount
      : null

  let median: number | null = null
  if (numericCount > 0) {
    const middle = Math.floor(numericCount / 2)
    if (numericCount % 2 === 1) {
      const middleCard = sorted[middle]
      median = middleCard ? getNumericValue(middleCard) : null
    } else {
      const lower = sorted[middle - 1]
      const upper = sorted[middle]
      median =
        lower && upper
          ? (getNumericValue(lower) + getNumericValue(upper)) / 2
          : null
    }
  }

  const unanimousConsensus =
    numericCount > 0 &&
    numericCount === values.length &&
    min !== null &&
    max !== null &&
    getNumericValue(min) === getNumericValue(max)

  return {
    kind: 'numeric',
    deck: deckId,
    numericCount,
    mean,
    median,
    min,
    max,
    unknownCount,
    coffeeCount,
    unanimousConsensus,
    suggestion:
      median === null ? null : nearestNumericCard(deck.cards, median),
  }
}

function nearestOrdinalCard(
  cards: readonly DeckCard[],
  targetRank: number,
): DeckCard | null {
  const first = cards[0]
  if (!first || !Number.isFinite(targetRank)) return null

  let closest = first
  let closestDistance = Math.abs(targetRank - first.order)

  for (const card of cards) {
    const distance = Math.abs(targetRank - card.order)
    if (distance < closestDistance || (distance === closestDistance && card.order < closest.order)) {
      closest = card
      closestDistance = distance
    }
  }

  return closest
}

function computeOrdinalDeckStats(
  deckId: 'tshirt',
  values: readonly string[],
): OrdinalDeckVoteStats {
  const deck = DECKS[deckId]
  const counts = new Map<string, number>()
  let sizeCount = 0
  let unknownCount = 0
  let coffeeCount = 0

  for (const value of values) {
    if (value === '?') {
      unknownCount += 1
      continue
    }
    if (value === 'coffee') {
      coffeeCount += 1
      continue
    }
    const card = getDeckCard(deckId, value)
    if (!card) continue
    counts.set(card.value, (counts.get(card.value) ?? 0) + 1)
    sizeCount += 1
  }

  const distribution: OrdinalDistributionEntry[] = deck.cards.map((card) => ({
    card,
    count: counts.get(card.value) ?? 0,
  }))
  const voted = distribution.filter((entry) => entry.count > 0)
  const min = voted[0]?.card ?? null
  const max = voted[voted.length - 1]?.card ?? null

  let highestCount = 0
  for (const entry of distribution) {
    if (entry.count > highestCount) highestCount = entry.count
  }
  const modeValues =
    highestCount > 0
      ? distribution
          .filter((entry) => entry.count === highestCount)
          .map((entry) => entry.card)
      : []

  const ranks: number[] = []
  for (const entry of distribution) {
    for (let index = 0; index < entry.count; index += 1) {
      ranks.push(entry.card.order)
    }
  }

  let medianRank: number | null = null
  if (ranks.length > 0) {
    const middle = Math.floor(ranks.length / 2)
    if (ranks.length % 2 === 1) {
      medianRank = ranks[middle] ?? null
    } else {
      const lower = ranks[middle - 1]
      const upper = ranks[middle]
      medianRank =
        lower !== undefined && upper !== undefined ? (lower + upper) / 2 : null
    }
  }

  let medianLabel: string | null = null
  if (medianRank !== null) {
    if (Number.isInteger(medianRank)) {
      medianLabel =
        deck.cards.find((card) => card.order === medianRank)?.label ?? null
    } else {
      const lowerCard = deck.cards.find(
        (card) => card.order === Math.floor(medianRank),
      )
      const upperCard = deck.cards.find(
        (card) => card.order === Math.ceil(medianRank),
      )
      medianLabel =
        lowerCard && upperCard
          ? `${lowerCard.label}–${upperCard.label}`
          : null
    }
  }

  const unanimousConsensus =
    sizeCount > 0 &&
    sizeCount === values.length &&
    min !== null &&
    max !== null &&
    min.value === max.value

  return {
    kind: 'ordinal',
    deck: deckId,
    sizeCount,
    distribution,
    modeValues,
    medianRank,
    medianLabel,
    min,
    max,
    unknownCount,
    coffeeCount,
    unanimousConsensus,
    suggestion:
      medianRank === null ? null : nearestOrdinalCard(deck.cards, medianRank),
  }
}

/**
 * Calcula estadísticas de una ronda según el mazo activo:
 * - Mazos numéricos: media/mediana/extremos sobre `numericValue`.
 * - Tallas: distribución, moda, mediana ordinal y sugerencia por rango.
 * Los votos `'?'` y `'coffee'` se cuentan aparte y no entran en las métricas.
 */
export function computeDeckStats(
  deckId: DeckId,
  values: readonly string[],
): DeckVoteStats {
  if (deckId === 'tshirt') {
    return computeOrdinalDeckStats(deckId, values)
  }
  return computeNumericDeckStats(deckId, values)
}

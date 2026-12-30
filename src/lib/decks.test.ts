import { describe, expect, it } from 'vitest'
import { DECKS, DECK_IDS, getDeck, getDeckBySuit, getDeckCard, getDeckValues, getDeckVoteLabel, isDeckEstimateValue, isDeckId, isDeckVoteValue, type DeckCard, type DeckId } from '@/lib/decks'

const EXPECTED_VALUES: Record<DeckId, readonly string[]> = {
  fibonacci: ['1', '2', '3', '5', '8', '13', '21', '34', '55', '89', '144', '233'],
  fibonacci_modified: ['1', '2', '3', '5', '8', '13', '20', '40', '100'],
  powers_of_two: ['1', '2', '4', '8', '16', '32', '64', '128', '256'],
  tshirt: ['xs', 's', 'm', 'l', 'xl', 'xxl', 'xxxl'],
}

const FIGURES_BY_DECK: Record<DeckId, Record<string, string>> = {
  fibonacci: {
    '13': 'Sota',
    '21': 'Caballo',
    '34': 'Reina',
    '55': 'Rey',
    '89': 'Emperador',
    '144': 'Emperatriz',
    '233': 'Gran Monarca',
  },
  fibonacci_modified: {
    '13': 'Sota',
    '20': 'Caballo',
    '40': 'Reina',
    '100': 'Rey',
  },
  powers_of_two: {
    '16': 'Sota',
    '32': 'Caballo',
    '64': 'Reina',
    '128': 'Rey',
    '256': 'Emperador',
  },
  tshirt: {},
}

function figureMap(cards: readonly DeckCard[]): Record<string, string> {
  const entries: Array<[string, string]> = []
  for (const card of cards) {
    if (card.figure !== undefined) entries.push([card.value, card.figure])
  }
  return Object.fromEntries(entries)
}

describe('decks', () => {
  it('define los cuatro ids de mazo y valida su pertenencia', () => {
    expect(DECK_IDS).toEqual([
      'fibonacci',
      'fibonacci_modified',
      'powers_of_two',
      'tshirt',
    ])
    for (const deckId of DECK_IDS) {
      expect(isDeckId(deckId)).toBe(true)
    }
    expect(isDeckId('fibonacci_clasica')).toBe(false)
    expect(isDeckId('')).toBe(false)
    expect(isDeckId('TSHIRT')).toBe(false)
  })

  it('asigna a cada mazo su palo, nombre, tipo y descripción', () => {
    expect(getDeck('fibonacci')).toMatchObject({
      id: 'fibonacci',
      suit: 'oros',
      label: 'Fibonacci clásica',
      kind: 'numeric',
    })
    expect(getDeck('fibonacci_modified')).toMatchObject({
      id: 'fibonacci_modified',
      suit: 'copas',
      label: 'Fibonacci modificada',
      kind: 'numeric',
    })
    expect(getDeck('powers_of_two')).toMatchObject({
      id: 'powers_of_two',
      suit: 'espadas',
      label: 'Potencias de dos',
      kind: 'numeric',
    })
    expect(getDeck('tshirt')).toMatchObject({
      id: 'tshirt',
      suit: 'bastos',
      label: 'Tallas de camiseta',
      kind: 'ordinal',
    })

    for (const deckId of DECK_IDS) {
      const deck = DECKS[deckId]
      expect(deck.id).toBe(deckId)
      expect(deck.description.trim().length).toBeGreaterThan(0)
      expect(deck.specialValues).toEqual(['?', 'coffee'])
    }
  })

  it('define las cartas, orden, etiquetas, stems y figuras de cada mazo', () => {
    for (const deckId of DECK_IDS) {
      const deck = DECKS[deckId]
      expect(deck.cards.map((card) => card.value)).toEqual(EXPECTED_VALUES[deckId])
      expect(deck.cards.map((card) => card.order)).toEqual(
        EXPECTED_VALUES[deckId].map((_, index) => index + 1),
      )
      expect(figureMap(deck.cards)).toEqual(FIGURES_BY_DECK[deckId])

      for (const card of deck.cards) {
        if (deck.kind === 'numeric') {
          expect(card.numericValue).toBe(Number(card.value))
          expect(card.label).toBe(card.value)
          expect(card.cardStem).toBe(card.value.padStart(3, '0'))
        } else {
          expect(card.numericValue).toBeUndefined()
          expect(card.figure).toBeUndefined()
          expect(card.label).toBe(card.value.toUpperCase())
          expect(card.cardStem).toBe(card.value)
        }
      }
    }

    expect(DECKS.fibonacci.cards.map((card) => card.cardStem)).toContain('001')
    expect(DECKS.fibonacci.cards.map((card) => card.cardStem)).toContain('233')
    expect(DECKS.fibonacci_modified.cards.find((card) => card.value === '20')).toMatchObject({
      cardStem: '020',
      figure: 'Caballo',
    })
    expect(DECKS.powers_of_two.cards.find((card) => card.value === '256')).toMatchObject({
      cardStem: '256',
      figure: 'Emperador',
    })
  })

  it('define las siete tallas en minúsculas con etiquetas en mayúsculas', () => {
    const deck = getDeck('tshirt')
    expect(deck.cards).toEqual([
      { value: 'xs', label: 'XS', cardStem: 'xs', order: 1 },
      { value: 's', label: 'S', cardStem: 's', order: 2 },
      { value: 'm', label: 'M', cardStem: 'm', order: 3 },
      { value: 'l', label: 'L', cardStem: 'l', order: 4 },
      { value: 'xl', label: 'XL', cardStem: 'xl', order: 5 },
      { value: 'xxl', label: 'XXL', cardStem: 'xxl', order: 6 },
      { value: 'xxxl', label: 'XXXL', cardStem: 'xxxl', order: 7 },
    ])
  })

  it('mapea palo ↔ mazo de forma biyectiva para salas nuevas', () => {
    expect(getDeckBySuit('oros').id).toBe('fibonacci')
    expect(getDeckBySuit('copas').id).toBe('fibonacci_modified')
    expect(getDeckBySuit('espadas').id).toBe('powers_of_two')
    expect(getDeckBySuit('bastos').id).toBe('tshirt')

    for (const deckId of DECK_IDS) {
      expect(getDeckBySuit(DECKS[deckId].suit).id).toBe(deckId)
    }
  })

  it('expone una carta de muestra válida para cada mazo', () => {
    expect(getDeck('fibonacci').previewCard).toBe('13')
    expect(getDeck('fibonacci_modified').previewCard).toBe('20')
    expect(getDeck('powers_of_two').previewCard).toBe('256')
    expect(getDeck('tshirt').previewCard).toBe('xl')

    for (const deckId of DECK_IDS) {
      const deck = DECKS[deckId]
      expect(isDeckEstimateValue(deckId, deck.previewCard)).toBe(true)
    }
  })

  it('busca cartas del mazo y rechaza valores de otros mazos o especiales', () => {
    expect(getDeckCard('fibonacci_modified', '20')).toMatchObject({
      label: '20',
      figure: 'Caballo',
    })
    expect(getDeckCard('powers_of_two', '256')?.figure).toBe('Emperador')
    expect(getDeckCard('tshirt', 'xl')?.label).toBe('XL')

    expect(getDeckCard('fibonacci_modified', '21')).toBeUndefined()
    expect(getDeckCard('powers_of_two', '3')).toBeUndefined()
    expect(getDeckCard('fibonacci', 'xs')).toBeUndefined()
    expect(getDeckCard('tshirt', '20')).toBeUndefined()
    expect(getDeckCard('fibonacci', '?')).toBeUndefined()
    expect(getDeckCard('fibonacci', 'coffee')).toBeUndefined()
  })

  it('valida valores de estimación y votos completos por mazo', () => {
    expect(isDeckEstimateValue('fibonacci', '233')).toBe(true)
    expect(isDeckEstimateValue('fibonacci', '20')).toBe(false)
    expect(isDeckEstimateValue('fibonacci', '?')).toBe(false)
    expect(isDeckEstimateValue('fibonacci', 'coffee')).toBe(false)

    expect(isDeckEstimateValue('fibonacci_modified', '20')).toBe(true)
    expect(isDeckEstimateValue('fibonacci_modified', '21')).toBe(false)
    expect(isDeckEstimateValue('fibonacci_modified', 'xs')).toBe(false)

    expect(isDeckEstimateValue('powers_of_two', '256')).toBe(true)
    expect(isDeckEstimateValue('powers_of_two', '233')).toBe(false)

    expect(isDeckEstimateValue('tshirt', 'xl')).toBe(true)
    expect(isDeckEstimateValue('tshirt', 'XL')).toBe(false)
    expect(isDeckEstimateValue('tshirt', '20')).toBe(false)

    for (const deckId of DECK_IDS) {
      expect(isDeckVoteValue(deckId, '?')).toBe(true)
      expect(isDeckVoteValue(deckId, 'coffee')).toBe(true)
      expect(isDeckVoteValue(deckId, deckId === 'tshirt' ? 's' : '1')).toBe(true)
      expect(isDeckVoteValue(deckId, 'desconocido')).toBe(false)
    }
    expect(isDeckVoteValue('tshirt', '5')).toBe(false)
    expect(isDeckVoteValue('fibonacci_modified', '21')).toBe(false)
    expect(isDeckVoteValue('powers_of_two', '100')).toBe(false)
  })

  it('resuelve etiquetas visibles y conserva el valor crudo si no pertenece al mazo', () => {
    expect(getDeckVoteLabel('fibonacci', '233')).toBe('233')
    expect(getDeckVoteLabel('fibonacci_modified', '100')).toBe('100')
    expect(getDeckVoteLabel('powers_of_two', '256')).toBe('256')
    expect(getDeckVoteLabel('tshirt', 'xxxl')).toBe('XXXL')
    expect(getDeckVoteLabel('fibonacci', '?')).toBe('No lo sé')
    expect(getDeckVoteLabel('tshirt', 'coffee')).toBe('Pausa para el café')
    expect(getDeckVoteLabel('fibonacci_modified', '21')).toBe('21')
    expect(getDeckVoteLabel('tshirt', 'ZZZ')).toBe('ZZZ')
  })

  it('devuelve las claves de estimación en orden sin especiales', () => {
    for (const deckId of DECK_IDS) {
      expect(getDeckValues(deckId)).toEqual(EXPECTED_VALUES[deckId])
      expect(getDeckValues(deckId)).not.toContain('?')
      expect(getDeckValues(deckId)).not.toContain('coffee')
    }
  })
})

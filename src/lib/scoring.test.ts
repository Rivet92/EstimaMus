import { describe, expect, it } from 'vitest'
import { NUMERIC_VALUES, type VoteValue } from '@/lib/cards'
import { computeDeckStats, computeVoteStats, nearestDeckValue } from '@/lib/scoring'

describe('nearestDeckValue', () => {
  it('devuelve el valor exacto cuando el objetivo pertenece a la baraja', () => {
    for (const value of NUMERIC_VALUES) {
      expect(nearestDeckValue(value)).toBe(value)
    }
  })

  it('elige el valor más cercano entre dos cartas de la baraja', () => {
    expect(nearestDeckValue(4)).toBe(3)
    expect(nearestDeckValue(6)).toBe(5)
    expect(nearestDeckValue(7)).toBe(8)
    expect(nearestDeckValue(150)).toBe(144)
  })

  it('en caso de empate gana siempre el valor menor', () => {
    expect(nearestDeckValue(1.5)).toBe(1)
    expect(nearestDeckValue(4)).toBe(3)
    expect(nearestDeckValue(6.5)).toBe(5)
    expect(nearestDeckValue(10.5)).toBe(8)
    expect(nearestDeckValue(17)).toBe(13)
    expect(nearestDeckValue(188.5)).toBe(144)
  })

  it('acota en los extremos de la baraja', () => {
    expect(nearestDeckValue(0)).toBe(1)
    expect(nearestDeckValue(-50)).toBe(1)
    expect(nearestDeckValue(0.9)).toBe(1)
    expect(nearestDeckValue(233)).toBe(233)
    expect(nearestDeckValue(300)).toBe(233)
    expect(nearestDeckValue(10_000)).toBe(233)
  })

  it('lanza RangeError si el objetivo no es finito', () => {
    expect(() => nearestDeckValue(Number.NaN)).toThrow(RangeError)
    expect(() => nearestDeckValue(Number.POSITIVE_INFINITY)).toThrow(RangeError)
    expect(() => nearestDeckValue(Number.NEGATIVE_INFINITY)).toThrow(RangeError)
  })
})

describe('computeVoteStats', () => {
  it('calcula las estadísticas con votos solo numéricos', () => {
    const stats = computeVoteStats(['1', '2', '3', '5', '8'])

    expect(stats).toEqual({
      numericCount: 5,
      mean: 3.8,
      median: 3,
      min: 1,
      max: 8,
      unknownCount: 0,
      coffeeCount: 0,
      unanimousConsensus: false,
      suggestion: 3,
    })
  })

  it('no redondea la media', () => {
    const stats = computeVoteStats(['1', '1', '2'])

    expect(stats.mean).toBe(4 / 3)
    expect(stats.median).toBe(1)
  })

  it('funciona con un único voto numérico', () => {
    const stats = computeVoteStats(['13'])

    expect(stats).toEqual({
      numericCount: 1,
      mean: 13,
      median: 13,
      min: 13,
      max: 13,
      unknownCount: 0,
      coffeeCount: 0,
      unanimousConsensus: true,
      suggestion: 13,
    })
  })

  it('calcula la mediana como media de los dos valores centrales si hay par', () => {
    const even = computeVoteStats(['2', '1'])

    expect(even.mean).toBe(1.5)
    expect(even.median).toBe(1.5)
    expect(even.min).toBe(1)
    expect(even.max).toBe(2)

    const fourValues = computeVoteStats(['1', '8', '2', '5'])

    expect(fourValues.median).toBe(3.5)
    expect(fourValues.suggestion).toBe(3)
  })

  it('elige la carta menor cuando la mediana empata entre dos valores de la baraja', () => {
    // Mediana 1,5: empate entre 1 y 2 → gana 1.
    const lowTie = computeVoteStats(['1', '2'])

    expect(lowTie.median).toBe(1.5)
    expect(lowTie.suggestion).toBe(1)

    // Mediana 4: empate entre 3 y 5 → gana 3.
    const midTie = computeVoteStats(['3', '5'])

    expect(midTie.median).toBe(4)
    expect(midTie.suggestion).toBe(3)
  })

  it('redondea la sugerencia a la carta más cercana en los extremos', () => {
    const top = computeVoteStats(['144', '233'])

    expect(top.median).toBe(188.5)
    expect(top.suggestion).toBe(144)

    const maxed = computeVoteStats(['233', '233'])

    expect(maxed.suggestion).toBe(233)
  })

  it('devuelve estadísticas numéricas nulas con votos solo especiales', () => {
    const stats = computeVoteStats(['?', 'coffee', '?'])

    expect(stats).toEqual({
      numericCount: 0,
      mean: null,
      median: null,
      min: null,
      max: null,
      unknownCount: 2,
      coffeeCount: 1,
      unanimousConsensus: false,
      suggestion: null,
    })
  })

  it('devuelve todo a cero o nulo cuando no hay votos', () => {
    expect(computeVoteStats([])).toEqual({
      numericCount: 0,
      mean: null,
      median: null,
      min: null,
      max: null,
      unknownCount: 0,
      coffeeCount: 0,
      unanimousConsensus: false,
      suggestion: null,
    })
  })

  it('marca consenso unánime solo si todos los votos emitidos son numéricos e iguales', () => {
    expect(computeVoteStats(['5', '5', '5']).unanimousConsensus).toBe(true)
    expect(computeVoteStats(['5']).unanimousConsensus).toBe(true)

    expect(computeVoteStats(['5', '5', '?']).unanimousConsensus).toBe(false)
    expect(computeVoteStats(['5', '5', 'coffee']).unanimousConsensus).toBe(false)
    expect(computeVoteStats(['5', '5', '8']).unanimousConsensus).toBe(false)
    expect(computeVoteStats(['?', '?']).unanimousConsensus).toBe(false)
    expect(computeVoteStats(['coffee']).unanimousConsensus).toBe(false)
    expect(computeVoteStats([]).unanimousConsensus).toBe(false)
  })

  it('excluye los votos especiales de todas las estadísticas numéricas', () => {
    const withSpecials: VoteValue[] = ['?', '8', 'coffee', '21', '?']
    const numericOnly: VoteValue[] = ['8', '21']

    const statsWithSpecials = computeVoteStats(withSpecials)
    const statsNumericOnly = computeVoteStats(numericOnly)

    expect(statsWithSpecials.numericCount).toBe(2)
    expect(statsWithSpecials.mean).toBe(14.5)
    expect(statsWithSpecials.median).toBe(14.5)
    expect(statsWithSpecials.min).toBe(8)
    expect(statsWithSpecials.max).toBe(21)
    expect(statsWithSpecials.suggestion).toBe(13)
    expect(statsWithSpecials.unknownCount).toBe(2)
    expect(statsWithSpecials.coffeeCount).toBe(1)

    expect(statsWithSpecials.mean).toBe(statsNumericOnly.mean)
    expect(statsWithSpecials.median).toBe(statsNumericOnly.median)
    expect(statsWithSpecials.min).toBe(statsNumericOnly.min)
    expect(statsWithSpecials.max).toBe(statsNumericOnly.max)
    expect(statsWithSpecials.suggestion).toBe(statsNumericOnly.suggestion)
  })

  it('no altera el orden del array de entrada', () => {
    const values: VoteValue[] = ['13', '2', '?', '5', '1']
    const snapshot = [...values]

    computeVoteStats(values)

    expect(values).toEqual(snapshot)
  })
})

describe('computeDeckStats · mazos numéricos', () => {
  it('conserva la semántica de Fibonacci clásica en el mazo fibonacci', () => {
    const stats = computeDeckStats('fibonacci', ['?', '8', 'coffee', '21', '?'])

    if (stats.kind !== 'numeric') throw new Error('Se esperaba un mazo numérico')
    expect(stats).toMatchObject({
      kind: 'numeric',
      deck: 'fibonacci',
      numericCount: 2,
      mean: 14.5,
      median: 14.5,
      unknownCount: 2,
      coffeeCount: 1,
      unanimousConsensus: false,
    })
    expect(stats.min?.value).toBe('8')
    expect(stats.max?.value).toBe('21')
    expect(stats.suggestion?.value).toBe('13')
  })

  it('calcula media, mediana, extremos y sugerencia en Fibonacci modificada', () => {
    const stats = computeDeckStats('fibonacci_modified', ['1', '5', '20', '?'])

    if (stats.kind !== 'numeric') throw new Error('Se esperaba un mazo numérico')
    expect(stats.numericCount).toBe(3)
    expect(stats.mean).toBe(26 / 3)
    expect(stats.median).toBe(5)
    expect(stats.min).toMatchObject({ value: '1', label: '1' })
    expect(stats.max).toMatchObject({ value: '20', label: '20', figure: 'Caballo' })
    expect(stats.suggestion).toMatchObject({ value: '5', label: '5' })
    expect(stats.unknownCount).toBe(1)
    expect(stats.coffeeCount).toBe(0)
    expect(stats.unanimousConsensus).toBe(false)
  })

  it('usa cada mazo y no mezcla valores de otros mazos', () => {
    const stats = computeDeckStats('fibonacci_modified', ['20', '21', '?'])

    if (stats.kind !== 'numeric') throw new Error('Se esperaba un mazo numérico')
    expect(stats.numericCount).toBe(1)
    expect(stats.mean).toBe(20)
    expect(stats.median).toBe(20)
    expect(stats.min?.value).toBe('20')
    expect(stats.max?.value).toBe('20')
    expect(stats.suggestion?.value).toBe('20')
    expect(stats.unknownCount).toBe(1)
    expect(stats.unanimousConsensus).toBe(false)
  })

  it('calcula potencias de dos con sus propias cartas y figuras', () => {
    const stats = computeDeckStats('powers_of_two', ['16', '64', '256'])

    if (stats.kind !== 'numeric') throw new Error('Se esperaba un mazo numérico')
    expect(stats.deck).toBe('powers_of_two')
    expect(stats.numericCount).toBe(3)
    expect(stats.mean).toBe(336 / 3)
    expect(stats.median).toBe(64)
    expect(stats.min).toMatchObject({ value: '16', figure: 'Sota' })
    expect(stats.max).toMatchObject({ value: '256', figure: 'Emperador' })
    expect(stats.suggestion).toMatchObject({ value: '64', figure: 'Reina' })
  })

  it('desempata la sugerencia por el valor menor en todos los mazos numéricos', () => {
    const modifiedLowTie = computeDeckStats('fibonacci_modified', ['8', '13'])
    if (modifiedLowTie.kind !== 'numeric') throw new Error('Se esperaba un mazo numérico')
    expect(modifiedLowTie.median).toBe(10.5)
    expect(modifiedLowTie.suggestion?.value).toBe('8')

    const modifiedHighTie = computeDeckStats('fibonacci_modified', ['20', '40'])
    if (modifiedHighTie.kind !== 'numeric') throw new Error('Se esperaba un mazo numérico')
    expect(modifiedHighTie.median).toBe(30)
    expect(modifiedHighTie.suggestion?.value).toBe('20')

    const powersLowTie = computeDeckStats('powers_of_two', ['4', '8'])
    if (powersLowTie.kind !== 'numeric') throw new Error('Se esperaba un mazo numérico')
    expect(powersLowTie.median).toBe(6)
    expect(powersLowTie.suggestion?.value).toBe('4')

    const powersInner = computeDeckStats('powers_of_two', ['16', '64'])
    if (powersInner.kind !== 'numeric') throw new Error('Se esperaba un mazo numérico')
    expect(powersInner.median).toBe(40)
    expect(powersInner.suggestion?.value).toBe('32')
  })

  it('acota la sugerencia en los extremos de cada mazo', () => {
    const modifiedTop = computeDeckStats('fibonacci_modified', ['40', '100'])
    if (modifiedTop.kind !== 'numeric') throw new Error('Se esperaba un mazo numérico')
    expect(modifiedTop.median).toBe(70)
    expect(modifiedTop.suggestion?.value).toBe('40')

    const powersMax = computeDeckStats('powers_of_two', ['256', '256'])
    if (powersMax.kind !== 'numeric') throw new Error('Se esperaba un mazo numérico')
    expect(powersMax.suggestion?.value).toBe('256')
    expect(powersMax.unanimousConsensus).toBe(true)
  })

  it('devuelve métricas nulas sin votos numéricos o solo con especiales', () => {
    const empty = computeDeckStats('fibonacci_modified', [])
    if (empty.kind !== 'numeric') throw new Error('Se esperaba un mazo numérico')
    expect(empty).toMatchObject({
      numericCount: 0,
      mean: null,
      median: null,
      min: null,
      max: null,
      unknownCount: 0,
      coffeeCount: 0,
      unanimousConsensus: false,
      suggestion: null,
    })

    const specials = computeDeckStats('powers_of_two', ['?', 'coffee', '?'])
    if (specials.kind !== 'numeric') throw new Error('Se esperaba un mazo numérico')
    expect(specials).toMatchObject({
      numericCount: 0,
      mean: null,
      median: null,
      min: null,
      max: null,
      unknownCount: 2,
      coffeeCount: 1,
      unanimousConsensus: false,
      suggestion: null,
    })
  })

  it('excluye especiales de las métricas y del consenso', () => {
    const withSpecials = computeDeckStats('fibonacci_modified', [
      '20',
      '?',
      '40',
      'coffee',
      '?',
    ])
    if (withSpecials.kind !== 'numeric') throw new Error('Se esperaba un mazo numérico')
    expect(withSpecials.numericCount).toBe(2)
    expect(withSpecials.mean).toBe(30)
    expect(withSpecials.median).toBe(30)
    expect(withSpecials.min?.value).toBe('20')
    expect(withSpecials.max?.value).toBe('40')
    expect(withSpecials.suggestion?.value).toBe('20')
    expect(withSpecials.unknownCount).toBe(2)
    expect(withSpecials.coffeeCount).toBe(1)
    expect(withSpecials.unanimousConsensus).toBe(false)

    const unanimous = computeDeckStats('fibonacci_modified', ['40', '40'])
    if (unanimous.kind !== 'numeric') throw new Error('Se esperaba un mazo numérico')
    expect(unanimous.unanimousConsensus).toBe(true)

    const withUnknown = computeDeckStats('fibonacci_modified', ['40', '40', '?'])
    if (withUnknown.kind !== 'numeric') throw new Error('Se esperaba un mazo numérico')
    expect(withUnknown.unanimousConsensus).toBe(false)

    const mixed = computeDeckStats('fibonacci_modified', ['40', '100'])
    if (mixed.kind !== 'numeric') throw new Error('Se esperaba un mazo numérico')
    expect(mixed.unanimousConsensus).toBe(false)
  })

  it('no altera el orden del array de entrada', () => {
    const values = ['40', '?', '5', '20']
    const snapshot = [...values]

    computeDeckStats('fibonacci_modified', values)

    expect(values).toEqual(snapshot)
  })
})

describe('computeDeckStats · tallas de camiseta', () => {
  it('devuelve distribución completa con ceros y métricas nulas sin votos', () => {
    const stats = computeDeckStats('tshirt', [])

    if (stats.kind !== 'ordinal') throw new Error('Se esperaba un mazo ordinal')
    expect(stats.deck).toBe('tshirt')
    expect(stats.sizeCount).toBe(0)
    expect(stats.distribution.map((entry) => [entry.card.label, entry.count])).toEqual([
      ['XS', 0],
      ['S', 0],
      ['M', 0],
      ['L', 0],
      ['XL', 0],
      ['XXL', 0],
      ['XXXL', 0],
    ])
    expect(stats.modeValues).toEqual([])
    expect(stats.medianRank).toBeNull()
    expect(stats.medianLabel).toBeNull()
    expect(stats.min).toBeNull()
    expect(stats.max).toBeNull()
    expect(stats.suggestion).toBeNull()
    expect(stats.unknownCount).toBe(0)
    expect(stats.coffeeCount).toBe(0)
    expect(stats.unanimousConsensus).toBe(false)
  })

  it('cuenta especiales sin mezclarlos en la distribución ni en las tallas', () => {
    const stats = computeDeckStats('tshirt', ['?', 'coffee', '?'])

    if (stats.kind !== 'ordinal') throw new Error('Se esperaba un mazo ordinal')
    expect(stats.sizeCount).toBe(0)
    expect(stats.distribution.every((entry) => entry.count === 0)).toBe(true)
    expect(stats.modeValues).toEqual([])
    expect(stats.medianRank).toBeNull()
    expect(stats.medianLabel).toBeNull()
    expect(stats.min).toBeNull()
    expect(stats.max).toBeNull()
    expect(stats.suggestion).toBeNull()
    expect(stats.unknownCount).toBe(2)
    expect(stats.coffeeCount).toBe(1)
    expect(stats.unanimousConsensus).toBe(false)
  })

  it('calcula distribución, moda única, mediana, extremos y sugerencia', () => {
    const stats = computeDeckStats('tshirt', ['xs', 'm', 'm', 'xl', '?'])

    if (stats.kind !== 'ordinal') throw new Error('Se esperaba un mazo ordinal')
    expect(stats.sizeCount).toBe(4)
    expect(stats.distribution.map((entry) => [entry.card.value, entry.count])).toEqual([
      ['xs', 1],
      ['s', 0],
      ['m', 2],
      ['l', 0],
      ['xl', 1],
      ['xxl', 0],
      ['xxxl', 0],
    ])
    expect(stats.modeValues.map((card) => card.label)).toEqual(['M'])
    expect(stats.medianRank).toBe(3)
    expect(stats.medianLabel).toBe('M')
    expect(stats.min?.label).toBe('XS')
    expect(stats.max?.label).toBe('XL')
    expect(stats.suggestion?.label).toBe('M')
    expect(stats.unknownCount).toBe(1)
    expect(stats.coffeeCount).toBe(0)
    expect(stats.unanimousConsensus).toBe(false)
  })

  it('calcula mediana par con rango .5 y etiqueta S–M', () => {
    const stats = computeDeckStats('tshirt', ['s', 'm'])

    if (stats.kind !== 'ordinal') throw new Error('Se esperaba un mazo ordinal')
    expect(stats.medianRank).toBe(2.5)
    expect(stats.medianLabel).toBe('S–M')
    expect(stats.modeValues.map((card) => card.label)).toEqual(['S', 'M'])
    expect(stats.suggestion?.label).toBe('S')
    expect(stats.min?.label).toBe('S')
    expect(stats.max?.label).toBe('M')
  })

  it('resuelve empates de moda y sugerencia a la talla menor', () => {
    const modeTie = computeDeckStats('tshirt', ['s', 's', 'm', 'l', 'l'])

    if (modeTie.kind !== 'ordinal') throw new Error('Se esperaba un mazo ordinal')
    expect(modeTie.modeValues.map((card) => card.label)).toEqual(['S', 'L'])
    expect(modeTie.medianRank).toBe(3)
    expect(modeTie.medianLabel).toBe('M')
    expect(modeTie.suggestion?.label).toBe('M')

    const suggestionTie = computeDeckStats('tshirt', ['xl', 'xxl'])
    if (suggestionTie.kind !== 'ordinal') throw new Error('Se esperaba un mazo ordinal')
    expect(suggestionTie.medianRank).toBe(5.5)
    expect(suggestionTie.medianLabel).toBe('XL–XXL')
    expect(suggestionTie.suggestion?.label).toBe('XL')
  })

  it('elige la talla intermedia exacta como sugerencia cuando coincide con la mediana', () => {
    const stats = computeDeckStats('tshirt', ['xs', 'xxxl'])

    if (stats.kind !== 'ordinal') throw new Error('Se esperaba un mazo ordinal')
    expect(stats.medianRank).toBe(4)
    expect(stats.medianLabel).toBe('L')
    expect(stats.suggestion?.label).toBe('L')
    expect(stats.modeValues.map((card) => card.label)).toEqual(['XS', 'XXXL'])
    expect(stats.min?.label).toBe('XS')
    expect(stats.max?.label).toBe('XXXL')
  })

  it('marca consenso unánime solo si todos los votos son la misma talla', () => {
    const unanimous = computeDeckStats('tshirt', ['xl', 'xl', 'xl'])
    if (unanimous.kind !== 'ordinal') throw new Error('Se esperaba un mazo ordinal')
    expect(unanimous.unanimousConsensus).toBe(true)
    expect(unanimous.modeValues.map((card) => card.label)).toEqual(['XL'])

    const withUnknown = computeDeckStats('tshirt', ['xl', 'xl', '?'])
    if (withUnknown.kind !== 'ordinal') throw new Error('Se esperaba un mazo ordinal')
    expect(withUnknown.unanimousConsensus).toBe(false)

    const withCoffee = computeDeckStats('tshirt', ['xl', 'coffee'])
    if (withCoffee.kind !== 'ordinal') throw new Error('Se esperaba un mazo ordinal')
    expect(withCoffee.unanimousConsensus).toBe(false)

    const mixed = computeDeckStats('tshirt', ['xl', 'xxl'])
    if (mixed.kind !== 'ordinal') throw new Error('Se esperaba un mazo ordinal')
    expect(mixed.unanimousConsensus).toBe(false)

    const specialsOnly = computeDeckStats('tshirt', ['?', 'coffee'])
    if (specialsOnly.kind !== 'ordinal') throw new Error('Se esperaba un mazo ordinal')
    expect(specialsOnly.unanimousConsensus).toBe(false)
  })

  it('no altera el orden del array de entrada', () => {
    const values = ['xl', '?', 's', 'm']
    const snapshot = [...values]

    computeDeckStats('tshirt', values)

    expect(values).toEqual(snapshot)
  })
})

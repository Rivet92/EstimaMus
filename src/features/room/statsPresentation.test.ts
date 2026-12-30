import { describe, expect, it } from 'vitest'
import { DECKS } from '@/lib/decks'
import {
  formatDeckCardLabel,
  formatOrdinalMode,
  getDistributionBarPercent,
  getMaxDistributionCount,
} from './statsPresentation'

describe('statsPresentation', () => {
  it('formatea las cartas solo con su valor visible, sin el nombre de la figura', () => {
    const modified = DECKS.fibonacci_modified.cards
    const caballo = modified.find((card) => card.value === '20')
    const cinco = modified.find((card) => card.value === '5')
    const talla = DECKS.tshirt.cards.find((card) => card.value === 'xl')

    expect(caballo && formatDeckCardLabel(caballo)).toBe('20')
    expect(cinco && formatDeckCardLabel(cinco)).toBe('5')
    expect(talla && formatDeckCardLabel(talla)).toBe('XL')
  })

  it('formatea la moda de tallas con única ganadora, empate y sin votos', () => {
    const sizes = DECKS.tshirt.cards
    const xs = sizes[0]
    const s = sizes[1]
    const l = sizes[3]

    expect(formatOrdinalMode([])).toBe('—')
    expect(xs && formatOrdinalMode([xs])).toBe('XS')
    expect(xs && s && l && formatOrdinalMode([s, l])).toBe('Empate: S, L')
  })

  it('calcula el máximo y los porcentajes de las barras de distribución', () => {
    const sizes = DECKS.tshirt.cards
    const distribution = sizes.map((card, index) => ({
      card,
      count: index === 1 ? 4 : index === 4 ? 2 : 0,
    }))

    expect(getMaxDistributionCount(distribution)).toBe(4)
    expect(getDistributionBarPercent(4, 4)).toBe(100)
    expect(getDistributionBarPercent(2, 4)).toBe(50)
    expect(getDistributionBarPercent(0, 4)).toBe(0)
    expect(getDistributionBarPercent(1, 0)).toBe(0)
    expect(getMaxDistributionCount([])).toBe(0)
  })
})

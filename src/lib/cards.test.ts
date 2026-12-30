import { describe, expect, it } from 'vitest'
import {
  CARD_BACK_ALT,
  CARD_BACK_FILE_NAME,
  CARD_BACK_PATH,
  CARD_IMAGE_HEIGHT,
  CARD_IMAGE_WIDTH,
  CARD_IMAGE_WIDTHS,
  CARD_VALUES,
  DEFAULT_SUIT,
  FIGURE_BY_VALUE,
  NUMERIC_VALUES,
  PALETTE,
  SUITS,
  SUIT_THEME,
  VOTE_VALUES,
  getCardAlt,
  getCardFileName,
  getCardPath,
  getCardSrcSet,
  getCardVariantPath,
  getDeckCardAlt,
  getDeckCardFileName,
  getDeckCardPath,
  getFigure,
  getSuitCssVariables,
  isNumericVoteValue,
  isSuit,
  isVoteValue,
} from '@/lib/cards'
import { DECKS, DECK_IDS, type DeckId } from '@/lib/decks'

describe('cards', () => {
  it('define los cuatro palos y el palo por defecto', () => {
    expect(SUITS).toEqual(['oros', 'copas', 'espadas', 'bastos'])
    expect(DEFAULT_SUIT).toBe('oros')
    expect(isSuit('oros')).toBe(true)
    expect(isSuit('copas')).toBe(true)
    expect(isSuit('espadas')).toBe(true)
    expect(isSuit('bastos')).toBe(true)
    expect(isSuit('treboles')).toBe(false)
    expect(isSuit('Oros')).toBe(false)
  })

  it('define los 12 valores numéricos y las 14 claves de voto en orden de baraja', () => {
    expect(NUMERIC_VALUES).toEqual([1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233])
    expect(VOTE_VALUES).toEqual([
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
    ])
    expect(CARD_VALUES).toEqual(VOTE_VALUES)
    expect(CARD_VALUES).toHaveLength(14)
  })

  it('valida claves de voto y valores numéricos', () => {
    expect(isVoteValue('13')).toBe(true)
    expect(isVoteValue('?')).toBe(true)
    expect(isVoteValue('coffee')).toBe(true)
    expect(isVoteValue('4')).toBe(false)
    expect(isVoteValue('13 ')).toBe(false)

    expect(isNumericVoteValue('233')).toBe(true)
    expect(isNumericVoteValue('?')).toBe(false)
    expect(isNumericVoteValue('coffee')).toBe(false)
    expect(isNumericVoteValue('0')).toBe(false)
  })

  it('asigna figuras solo a las cartas que las tienen', () => {
    expect(FIGURE_BY_VALUE).toEqual({
      13: 'Sota',
      21: 'Caballo',
      34: 'Reina',
      55: 'Rey',
      89: 'Emperador',
      144: 'Emperatriz',
      233: 'Gran Monarca',
    })
    expect(getFigure(13)).toBe('Sota')
    expect(getFigure(1)).toBeNull()
    expect(getFigure(5)).toBeNull()
    expect(getFigure(8)).toBeNull()
  })

  it('genera nombres de archivo y rutas de carta', () => {
    expect(getCardFileName('oros', '1')).toBe('oros_001.webp')
    expect(getCardFileName('oros', '13')).toBe('oros_013.webp')
    expect(getCardFileName('copas', '100')).toBe('copas_100.webp')
    expect(getCardFileName('espadas', '?')).toBe('espadas_interrogante.webp')
    expect(getCardFileName('bastos', 'coffee')).toBe('bastos_pausa_cafe.webp')
    expect(getCardFileName('oros', '13', 'png')).toBe('oros_013.png')
    expect(getCardFileName('oros', '13', '.png')).toBe('oros_013.png')

    expect(getCardPath('oros', '1')).toBe('/cartas/webp/oros_001.webp')
    expect(getCardPath('oros', '13')).toBe('/cartas/webp/oros_013.webp')
    expect(getCardPath('copas', '?')).toBe('/cartas/webp/copas_interrogante.webp')
    expect(getCardPath('bastos', 'coffee')).toBe('/cartas/webp/bastos_pausa_cafe.webp')
  })

  it('genera rutas y srcset de las variantes responsivas de las cartas', () => {
    expect(CARD_IMAGE_WIDTHS).toEqual([256, 384, 480])
    expect(getCardVariantPath('oros', '13', 256)).toBe('/cartas/webp/oros_013-256.webp')
    expect(getCardVariantPath('oros', '13', 384)).toBe('/cartas/webp/oros_013-384.webp')
    expect(getCardVariantPath('oros', '13', 480)).toBe('/cartas/webp/oros_013.webp')
    expect(getCardVariantPath('bastos', 'coffee', 256)).toBe(
      '/cartas/webp/bastos_pausa_cafe-256.webp',
    )
    expect(getCardSrcSet('oros', '13')).toBe(
      '/cartas/webp/oros_013-256.webp 256w, /cartas/webp/oros_013-384.webp 384w, /cartas/webp/oros_013.webp 480w',
    )
  })

  it('genera textos alternativos accesibles', () => {
    expect(getCardAlt('oros', '13')).toBe('Carta 13 de oros: Sota')
    expect(getCardAlt('bastos', 'xl')).toBe('Carta XL de bastos: camiseta talla XL')
    expect(getCardAlt('copas', '?')).toBe('Carta ? de copas')
    expect(getCardAlt('espadas', 'coffee')).toBe('Carta de pausa para el café de espadas')
  })

  it('genera rutas y nombres para las 45 cartas de los cuatro mazos', () => {
    let total = 0
    for (const deckId of DECK_IDS) {
      const deck = DECKS[deckId]
      for (const card of deck.cards) {
        total += 1
        const fileName = `${deck.suit}_${card.cardStem}.webp`
        expect(getCardFileName(deck.suit, card.value)).toBe(fileName)
        expect(getDeckCardFileName(deckId, card.value)).toBe(fileName)
        expect(getCardPath(deck.suit, card.value)).toBe(`/cartas/webp/${fileName}`)
        expect(getDeckCardPath(deckId, card.value)).toBe(`/cartas/webp/${fileName}`)

        const expectedAlt =
          deck.kind === 'ordinal'
            ? `Carta ${card.label} de ${deck.suit}: camiseta talla ${card.label}`
            : card.figure
              ? `Carta ${card.label} de ${deck.suit}: ${card.figure}`
              : `Carta ${card.label} de ${deck.suit}`
        expect(getCardAlt(deck.suit, card.value)).toBe(expectedAlt)
        expect(getDeckCardAlt(deckId, deck.suit, card.value)).toBe(expectedAlt)
      }
      for (const value of deck.specialValues) {
        total += 1
        const stem = value === '?' ? 'interrogante' : 'pausa_cafe'
        const fileName = `${deck.suit}_${stem}.webp`
        expect(getCardFileName(deck.suit, value)).toBe(fileName)
        expect(getDeckCardFileName(deckId, value)).toBe(fileName)
        expect(getCardPath(deck.suit, value)).toBe(`/cartas/webp/${fileName}`)
        expect(getDeckCardPath(deckId, value)).toBe(`/cartas/webp/${fileName}`)
        const expectedAlt =
          value === '?'
            ? `Carta ? de ${deck.suit}`
            : `Carta de pausa para el café de ${deck.suit}`
        expect(getCardAlt(deck.suit, value)).toBe(expectedAlt)
        expect(getDeckCardAlt(deckId, deck.suit, value)).toBe(expectedAlt)
      }
    }
    expect(total).toBe(45)
  })

  it('genera rutas y alt de las cartas con ilustración nueva y versiones propias', () => {
    const cases: ReadonlyArray<{
      deckId: DeckId
      value: string
      fileName: string
      alt: string
    }> = [
      {
        deckId: 'fibonacci_modified',
        value: '20',
        fileName: 'copas_020.webp',
        alt: 'Carta 20 de copas: Caballo',
      },
      {
        deckId: 'powers_of_two',
        value: '4',
        fileName: 'espadas_004.webp',
        alt: 'Carta 4 de espadas',
      },
      {
        deckId: 'powers_of_two',
        value: '256',
        fileName: 'espadas_256.webp',
        alt: 'Carta 256 de espadas: Emperador',
      },
      {
        deckId: 'tshirt',
        value: 'xs',
        fileName: 'bastos_xs.webp',
        alt: 'Carta XS de bastos: camiseta talla XS',
      },
      {
        deckId: 'tshirt',
        value: 'xxxl',
        fileName: 'bastos_xxxl.webp',
        alt: 'Carta XXXL de bastos: camiseta talla XXXL',
      },
      {
        deckId: 'fibonacci',
        value: '13',
        fileName: 'oros_013.webp',
        alt: 'Carta 13 de oros: Sota',
      },
    ]

    for (const item of cases) {
      const deck = DECKS[item.deckId]
      expect(getCardFileName(deck.suit, item.value)).toBe(item.fileName)
      expect(getCardPath(deck.suit, item.value)).toBe(
        `/cartas/webp/${item.fileName}`,
      )
      expect(getCardAlt(deck.suit, item.value)).toBe(item.alt)
      expect(getDeckCardAlt(item.deckId, deck.suit, item.value)).toBe(item.alt)
    }

    expect(getCardFileName('oros', '13', 'png')).toBe('oros_013.png')
    expect(getCardFileName('bastos', 'XL')).toBe('bastos_xl.webp')
    expect(getDeckCardPath('fibonacci_modified', '040')).toBe(
      '/cartas/webp/copas_040.webp',
    )
  })

  it('genera los 8 especiales de los cuatro palos', () => {
    for (const deckId of DECK_IDS) {
      const deck = DECKS[deckId]
      expect(getCardPath(deck.suit, '?')).toBe(
        `/cartas/webp/${deck.suit}_interrogante.webp`,
      )
      expect(getCardPath(deck.suit, 'coffee')).toBe(
        `/cartas/webp/${deck.suit}_pausa_cafe.webp`,
      )
    }

    for (const suit of SUITS) {
      expect(getCardAlt(suit, '?')).toBe(`Carta ? de ${suit}`)
      expect(getCardAlt(suit, 'coffee')).toBe(
        `Carta de pausa para el café de ${suit}`,
      )
    }
  })

  it('expone las constantes de imagen y dorso', () => {
    expect(CARD_IMAGE_WIDTH).toBe(480)
    expect(CARD_IMAGE_HEIGHT).toBe(720)
    expect(CARD_BACK_FILE_NAME).toBe('dorso_comun.webp')
    expect(CARD_BACK_PATH).toBe('/cartas/webp/dorso_comun.webp')
    expect(CARD_BACK_ALT).toBe('Dorso de carta')
  })

  it('expone la paleta exacta', () => {
    expect(PALETTE).toEqual({
      ink: '#2a1a13',
      inkSoft: '#4a3022',
      parchment: '#f3e4c4',
      parchmentLight: '#f8eed6',
      cream: '#f7eed7',
      gold: '#d9a441',
      goldDark: '#96651f',
      goldLight: '#f4d488',
      goldPale: '#f8e6b6',
    })
  })

  it('define el tema de cada palo y sus variables CSS', () => {
    expect(SUIT_THEME.oros).toEqual({
      label: 'Oros',
      main: '#a8232a',
      light: '#d45448',
      bg: '#7b1b1f',
      bgDark: '#551216',
    })
    expect(SUIT_THEME.copas).toEqual({
      label: 'Copas',
      main: '#a3264a',
      light: '#c94a6b',
      bg: '#44214f',
      bgDark: '#2c1436',
    })
    expect(SUIT_THEME.espadas).toEqual({
      label: 'Espadas',
      main: '#223f74',
      light: '#4268a4',
      bg: '#1b3159',
      bgDark: '#12213f',
    })
    expect(SUIT_THEME.bastos).toEqual({
      label: 'Bastos',
      main: '#4f7038',
      light: '#86a15c',
      bg: '#24452f',
      bgDark: '#173020',
    })

    expect(getSuitCssVariables('copas')).toEqual({
      '--suit-main': '#a3264a',
      '--suit-light': '#c94a6b',
      '--suit-bg': '#44214f',
      '--suit-bg-dark': '#2c1436',
    })
  })
})

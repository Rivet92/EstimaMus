import { getDeckCard, getDeckVoteLabel, type DeckId } from './decks'

export type SimpleCardSize = 'short' | 'medium' | 'long'

export type SimpleCardContent =
  | { kind: 'label'; label: string; size: SimpleCardSize }
  | { kind: 'icon'; icon: 'help' | 'coffee' }

/** Contenido de una carta en vista simplificada: etiqueta grande o icono especial. */
export function getSimpleCardContent(deckId: DeckId, value: string): SimpleCardContent {
  if (value === '?') return { kind: 'icon', icon: 'help' }
  if (value === 'coffee') return { kind: 'icon', icon: 'coffee' }

  const card = getDeckCard(deckId, value)
  const label = card?.label ?? getDeckVoteLabel(deckId, value)
  const length = label.length
  const size: SimpleCardSize = length <= 2 ? 'short' : length === 3 ? 'medium' : 'long'
  return { kind: 'label', label, size }
}

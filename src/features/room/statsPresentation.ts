import type { DeckCard } from '@/lib/decks'
import type { OrdinalDistributionEntry } from '@/lib/scoring'

/** Etiqueta visible de una carta en estadísticas y selector de estimación (solo valor). */
export function formatDeckCardLabel(card: DeckCard): string {
  return card.label
}

/** Moda de tallas: talla única, empate con etiquetas separadas o guion si no hay votos. */
export function formatOrdinalMode(modeValues: readonly DeckCard[]): string {
  const [first] = modeValues
  if (!first) return '—'
  if (modeValues.length === 1) return first.label
  return `Empate: ${modeValues.map((card) => card.label).join(', ')}`
}

/** Altura relativa (0–100) de una barra de distribución respecto al máximo. */
export function getDistributionBarPercent(count: number, maxCount: number): number {
  if (count <= 0 || maxCount <= 0) return 0
  return Math.round((count / maxCount) * 100)
}

/** Mayor frecuencia de una distribución; 0 si todas las tallas tienen 0 votos. */
export function getMaxDistributionCount(
  distribution: readonly OrdinalDistributionEntry[],
): number {
  let max = 0
  for (const entry of distribution) {
    if (entry.count > max) max = entry.count
  }
  return max
}

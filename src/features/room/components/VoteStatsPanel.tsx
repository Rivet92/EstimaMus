import { useId } from 'react'
import { BadgeCheck } from 'lucide-react'
import { GameCard } from '@/components/GameCard'
import type { Suit } from '@/lib/cards'
import type { DeckCard, DeckId } from '@/lib/decks'
import { formatDecimalEs1 } from '@/lib/format'
import type { DeckVoteStats } from '@/lib/scoring'
import {
  formatDeckCardLabel,
  formatOrdinalMode,
  getDistributionBarPercent,
  getMaxDistributionCount,
} from '../statsPresentation'

export interface VoteStatsPanelProps {
  stats: DeckVoteStats
  deck: DeckId
  suit: Suit
}

interface StatItemProps {
  label: string
  value: string
}

function StatItem({ label, value }: StatItemProps) {
  return (
    <div className="rounded-lg bg-parchment-light/80 px-3 py-2 ring-1 ring-gold-dark/15">
      <dt className="text-xs font-medium break-words text-ink-soft">{label}</dt>
      <dd className="font-display text-lg font-semibold text-ink">{value}</dd>
    </div>
  )
}

function CommonStatItems({ stats }: { stats: DeckVoteStats }) {
  return (
    <>
      <StatItem label="Mínimo" value={stats.min?.label ?? '—'} />
      <StatItem label="Máximo" value={stats.max?.label ?? '—'} />
      <StatItem label="No lo sé (?)" value={String(stats.unknownCount)} />
      <StatItem label="Pausa para el café" value={String(stats.coffeeCount)} />
    </>
  )
}

interface SuggestionCardProps {
  card: DeckCard | null
  deck: DeckId
  suit: Suit
  hint: string
  emptyTitle: string
  emptyHint: string
}

function SuggestionCard({
  card,
  deck,
  suit,
  hint,
  emptyTitle,
  emptyHint,
}: SuggestionCardProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-gold bg-parchment-light p-3">
      {card ? (
        <>
          <GameCard
            deck={deck}
            suit={suit}
            value={card.value}
            loading="lazy"
            decoding="async"
            sizes="56px"
            className="aspect-[2/3] w-14 shrink-0 object-cover shadow-md"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="font-display text-base font-semibold break-words text-ink">
              Sugerencia: {formatDeckCardLabel(card)}
            </p>
            <p className="text-xs text-ink-soft">{hint}</p>
          </div>
        </>
      ) : (
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="font-display text-base font-semibold text-ink">{emptyTitle}</p>
          <p className="text-xs text-ink-soft">{emptyHint}</p>
        </div>
      )}
    </div>
  )
}

/** Estadísticas, consenso y sugerencia de una ronda revelada. */
export function VoteStatsPanel({ stats, deck, suit }: VoteStatsPanelProps) {
  const headingId = useId()
  const maxCount = stats.kind === 'ordinal' ? getMaxDistributionCount(stats.distribution) : 0

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-xl bg-card p-4 text-ink ring-1 ring-gold-dark/25"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={headingId} className="font-display text-lg font-semibold text-ink">
          Resultados de la ronda
        </h3>
        {stats.unanimousConsensus ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-pale px-2.5 py-1 text-xs font-semibold text-ink ring-1 ring-gold-dark/40">
            <BadgeCheck aria-hidden="true" className="size-4 text-success-ink" />
            Consenso unánime
          </span>
        ) : null}
      </div>

      {stats.kind === 'numeric' ? (
        <>
          {stats.numericCount === 0 ? (
            <p className="rounded-lg border border-gold-dark/25 bg-gold-pale/60 px-3 py-2 text-sm text-ink">
              Sin votos numéricos en esta ronda
            </p>
          ) : null}

          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <StatItem label="Votos numéricos" value={String(stats.numericCount)} />
            <StatItem
              label="Media"
              value={stats.mean === null ? '—' : formatDecimalEs1(stats.mean)}
            />
            <StatItem
              label="Mediana"
              value={stats.median === null ? '—' : formatDecimalEs1(stats.median)}
            />
            <CommonStatItems stats={stats} />
          </dl>

          <SuggestionCard
            card={stats.suggestion}
            deck={deck}
            suit={suit}
            hint="Carta de la baraja más cercana a la mediana."
            emptyTitle="Sin sugerencia"
            emptyHint="No hay votos numéricos en esta ronda; elige igualmente una estimación final."
          />
        </>
      ) : (
        <>
          {stats.sizeCount === 0 ? (
            <p className="rounded-lg border border-gold-dark/25 bg-gold-pale/60 px-3 py-2 text-sm text-ink">
              Sin votos de talla en esta ronda
            </p>
          ) : null}

          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <StatItem label="Votos de talla" value={String(stats.sizeCount)} />
            <StatItem label="Moda" value={formatOrdinalMode(stats.modeValues)} />
            <StatItem label="Mediana" value={stats.medianLabel ?? '—'} />
            <CommonStatItems stats={stats} />
          </dl>

          <div className="rounded-lg bg-parchment-light/60 p-3 ring-1 ring-gold-dark/15">
            <p className="mb-2 text-xs font-semibold tracking-wide text-ink-soft uppercase">
              Distribución por talla
            </p>
            <ul aria-label="Distribución por talla" className="flex flex-col gap-1.5">
              {stats.distribution.map((entry) => {
                const percent = getDistributionBarPercent(entry.count, maxCount)
                return (
                  <li key={entry.card.value} className="flex items-center gap-2 text-sm">
                    <span className="w-10 shrink-0 font-display font-semibold text-ink">
                      {entry.card.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-ink/10"
                    >
                      <span
                        className="block h-full rounded-full bg-suit-main"
                        style={{ width: `${percent}%` }}
                      />
                    </span>
                    <span className="w-6 shrink-0 text-right font-semibold tabular-nums text-ink">
                      {entry.count}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>

          <SuggestionCard
            card={stats.suggestion}
            deck={deck}
            suit={suit}
            hint="Talla más cercana a la mediana ordinal."
            emptyTitle="Sin sugerencia"
            emptyHint="No hay votos de talla en esta ronda; elige igualmente una estimación final."
          />
        </>
      )}
    </section>
  )
}

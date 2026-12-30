import { useState } from 'react'
import { ChevronDown, History } from 'lucide-react'
import { AppTooltip } from '@/components/AppTooltip'
import { Button } from '@/components/ui/button'
import { getDeckVoteLabel, type DeckId } from '@/lib/decks'
import { formatDateTimeEs } from '@/lib/format'
import type { Item } from '@/lib/types'
import { ItemRoundsHistory } from './ItemRoundsHistory'
import { ItemSummary } from './ItemSummary'

interface EstimatedItemsSectionProps {
  roomId: string
  headingId: string
  deck: DeckId
  estimatedItems: Item[]
  memberNameById: ReadonlyMap<string, string>
}

export function EstimatedItemsSection({
  roomId,
  headingId,
  deck,
  estimatedItems,
  memberNameById,
}: EstimatedItemsSectionProps) {
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null)

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <h2 id={headingId} className="font-display text-base font-semibold text-ink">
          Estimados
        </h2>
        <span
          className="text-xs font-medium text-ink-soft"
          aria-label={`${estimatedItems.length} estimados`}
        >
          {estimatedItems.length}
        </span>
      </div>

      {estimatedItems.length === 0 ? (
        <p className="text-xs text-ink-soft">Aún no hay estimaciones guardadas.</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {estimatedItems.map((item) => {
            const estimatorName = item.estimated_by
              ? (memberNameById.get(item.estimated_by) ?? 'Anfitrión')
              : 'Miembro'
            const dateLabel = item.estimated_at ? formatDateTimeEs(item.estimated_at) : ''
            const finalLabel =
              item.final_value === null ? '—' : getDeckVoteLabel(deck, item.final_value)
            const estimatorLine = `Estimado por ${estimatorName}${dateLabel ? ` · ${dateLabel}` : ''}`
            const isExpanded = expandedItemId === item.id
            const historyPanelId = `${headingId}-history-${item.id}`
            return (
              <li
                key={item.id}
                className="flex flex-col gap-2 rounded-lg bg-card p-2 ring-1 ring-foreground/10"
              >
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex min-h-8 min-w-8 shrink-0 items-center justify-center rounded-md bg-suit-main/10 px-1.5 font-display text-base font-semibold text-suit-main ring-1 ring-suit-main/25 dark:bg-gold-pale dark:text-gold-light dark:ring-gold-dark/50">
                    <span className="sr-only">Nota final: </span>
                    {finalLabel}
                  </span>
                  <div className="min-w-0 flex-1">
                    <ItemSummary item={item} showDescription={false} />
                    <AppTooltip content={estimatorLine}>
                      <p className="truncate text-[11px] text-ink-soft">
                        {estimatorName}
                        {dateLabel ? ` · ${dateLabel}` : ''}
                      </p>
                    </AppTooltip>
                  </div>
                  <AppTooltip content={isExpanded ? 'Ocultar historial de rondas' : 'Ver historial de rondas'}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 shrink-0"
                      aria-expanded={isExpanded}
                      aria-controls={historyPanelId}
                      aria-label={`${isExpanded ? 'Ocultar' : 'Ver'} historial de rondas de ${item.title}`}
                      onClick={() => setExpandedItemId(isExpanded ? null : item.id)}
                    >
                      {isExpanded ? (
                        <ChevronDown aria-hidden="true" className="size-4" />
                      ) : (
                        <History aria-hidden="true" className="size-4" />
                      )}
                    </Button>
                  </AppTooltip>
                </div>
                {isExpanded ? (
                  <div id={historyPanelId}>
                    <ItemRoundsHistory
                      roomId={roomId}
                      itemId={item.id}
                      deck={deck}
                      memberNameById={memberNameById}
                    />
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

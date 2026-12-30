import { Loader2, Play } from 'lucide-react'
import { AppTooltip } from '@/components/AppTooltip'
import { Button } from '@/components/ui/button'
import type { Item } from '@/lib/types'
import { ItemRowActions } from './ItemRowActions'
import { ItemSummary } from './ItemSummary'

interface PendingItemsSectionProps {
  headingId: string
  startHelpId: string
  pendingItems: Item[]
  isHost: boolean
  startDisabledReason: string | null
  startButtonsDisabled: boolean
  startingItemId: string | null
  onStart: (item: Item) => void
  onEdit: (item: Item) => void
  onDelete: (item: Item) => void
}

export function PendingItemsSection({
  headingId,
  startHelpId,
  pendingItems,
  isHost,
  startDisabledReason,
  startButtonsDisabled,
  startingItemId,
  onStart,
  onEdit,
  onDelete,
}: PendingItemsSectionProps) {
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <h2 id={headingId} className="font-display text-base font-semibold text-ink">
          Pendientes
        </h2>
        <span
          className="text-xs font-medium text-ink-soft"
          aria-label={`${pendingItems.length} pendientes`}
        >
          {pendingItems.length}
        </span>
      </div>

      {startDisabledReason ? (
        <p id={startHelpId} className="text-xs text-ink-soft">
          {startDisabledReason}
        </p>
      ) : null}

      {pendingItems.length === 0 ? (
        <p className="text-xs text-ink-soft">No hay elementos pendientes.</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {pendingItems.map((item) => {
            const isStartingThis = startingItemId === item.id
            return (
              <li
                key={item.id}
                className="flex flex-col gap-1.5 rounded-lg bg-card p-2 ring-1 ring-foreground/10"
              >
                <ItemSummary item={item} />

                {isHost ? (
                  <div className="flex items-center gap-1.5">
                    <AppTooltip content={startDisabledReason}>
                      <Button
                        type="button"
                        size="sm"
                        className="h-8 min-w-0 flex-1 px-2 text-xs"
                        disabled={startButtonsDisabled}
                        aria-describedby={startDisabledReason ? startHelpId : undefined}
                        onClick={() => {
                          onStart(item)
                        }}
                      >
                        {isStartingThis ? (
                          <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
                        ) : (
                          <Play aria-hidden="true" className="size-3.5" />
                        )}
                        {isStartingThis ? 'Iniciando…' : 'Iniciar'}
                      </Button>
                    </AppTooltip>
                    <ItemRowActions
                      itemTitle={item.title}
                      deleteLabel="Borrar"
                      disabled={startingItemId !== null}
                      onEdit={() => onEdit(item)}
                      onDelete={() => onDelete(item)}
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

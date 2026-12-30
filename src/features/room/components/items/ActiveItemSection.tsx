import { Loader2, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Item } from '@/lib/types'
import { ItemRowActions } from './ItemRowActions'
import { ItemSummary } from './ItemSummary'

interface ActiveItemSectionProps {
  headingId: string
  activeItem: Item | null
  showSyncingCard: boolean
  canManage?: boolean
  busyAction?: 'postpone' | 'delete' | null
  onPostpone?: () => void
  onEdit?: () => void
  onDelete?: () => void
}

export function ActiveItemSection({
  headingId,
  activeItem,
  showSyncingCard,
  canManage = false,
  busyAction = null,
  onPostpone,
  onEdit,
  onDelete,
}: ActiveItemSectionProps) {
  if (!activeItem && !showSyncingCard) return null

  const isPostponing = busyAction === 'postpone'
  const isDeleting = busyAction === 'delete'
  const disabled = busyAction !== null

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-1.5">
      <h2 id={headingId} className="font-display text-base font-semibold text-ink">
        En curso
      </h2>
      {activeItem ? (
        <article className="flex flex-col gap-1.5 rounded-lg border border-gold bg-card p-2 shadow-sm ring-1 ring-suit-main/20">
          <ItemSummary item={activeItem} titleAs="h3" className="flex flex-col gap-1" />

          {canManage ? (
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                className="h-8 min-w-0 flex-1 px-2 text-xs"
                disabled={disabled}
                onClick={() => {
                  onPostpone?.()
                }}
              >
                {isPostponing ? (
                  <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
                ) : (
                  <RotateCcw aria-hidden="true" className="size-3.5" />
                )}
                {isPostponing ? 'Posponiendo…' : 'Posponer'}
              </Button>
              <ItemRowActions
                itemTitle={activeItem.title}
                disabled={disabled}
                deleting={isDeleting}
                onEdit={() => onEdit?.()}
                onDelete={() => onDelete?.()}
              />
            </div>
          ) : null}
        </article>
      ) : (
        <div
          role="status"
          className="flex items-center gap-1.5 rounded-lg border border-border/40 bg-muted/40 p-2 text-xs text-ink-soft"
        >
          <Loader2 aria-hidden="true" className="size-3.5 shrink-0 animate-spin" />
          Actualizando la mesa…
        </div>
      )}
    </section>
  )
}

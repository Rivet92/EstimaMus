import { AppTooltip } from '@/components/AppTooltip'
import type { Item } from '@/lib/types'
import { cn } from '@/lib/utils'

interface ItemSummaryProps {
  item: Pick<Item, 'title' | 'description'>
  titleAs?: 'p' | 'h3'
  showDescription?: boolean
  className?: string
}

/** Título y descripción truncados de un elemento, con tooltip del texto completo. */
export function ItemSummary({
  item,
  titleAs = 'p',
  showDescription = true,
  className,
}: ItemSummaryProps) {
  const Title = titleAs

  return (
    <div className={cn('min-w-0', className)}>
      <AppTooltip content={item.title}>
        <Title className="truncate text-sm font-semibold text-ink">{item.title}</Title>
      </AppTooltip>
      {showDescription && item.description ? (
        <AppTooltip content={item.description}>
          <p className="line-clamp-1 text-xs break-words text-ink-soft">{item.description}</p>
        </AppTooltip>
      ) : null}
    </div>
  )
}

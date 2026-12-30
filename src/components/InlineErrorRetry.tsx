import type { ReactNode } from 'react'
import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface InlineErrorRetryProps {
  message: ReactNode
  onRetry: () => void
  variant?: 'banner' | 'inline'
  buttonClassName?: string
  className?: string
}

/** Mensaje de error en línea con botón de reintento. */
export function InlineErrorRetry({
  message,
  onRetry,
  variant = 'inline',
  buttonClassName,
  className,
}: InlineErrorRetryProps) {
  const isBanner = variant === 'banner'

  return (
    <div
      className={cn(
        isBanner
          ? 'flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive'
          : 'flex flex-wrap items-center gap-2',
        className,
      )}
    >
      <p
        role="alert"
        className={cn(
          !isBanner && 'text-xs font-medium text-destructive',
        )}
      >
        {message}
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={cn(isBanner ? 'h-9 bg-card text-ink' : 'h-8 bg-card', buttonClassName)}
        onClick={onRetry}
      >
        <RefreshCw aria-hidden="true" className={isBanner ? 'size-3.5' : 'size-3'} />
        Reintentar
      </Button>
    </div>
  )
}

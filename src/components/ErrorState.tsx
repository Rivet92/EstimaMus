import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface ErrorStateProps {
  title: string
  message: string
  onRetry?: () => void
  retrying?: boolean
  backTo?: { to: string; label: string }
  showIcon?: boolean
  headingLevel?: 'h1' | 'h2'
  titleClassName?: string
  buttonClassName?: string
  className?: string
  icon?: ReactNode
}

/** Panel de error reutilizable con reintento y enlace de vuelta opcionales. */
export function ErrorState({
  title,
  message,
  onRetry,
  retrying = false,
  backTo,
  showIcon = true,
  headingLevel = 'h1',
  titleClassName = 'font-display text-2xl font-semibold text-ink',
  buttonClassName = 'h-10 bg-card',
  className,
  icon,
}: ErrorStateProps) {
  const Heading = headingLevel

  return (
    <div
      role="alert"
      className={cn(
        'flex w-full flex-col items-center gap-4 rounded-2xl border border-destructive/25 bg-destructive/5 px-5 py-10',
        className,
      )}
    >
      {showIcon ? (
        <span
          aria-hidden="true"
          className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive"
        >
          {icon ?? <RefreshCw className="size-5" />}
        </span>
      ) : null}
      <div className="flex flex-col gap-1">
        <Heading className={titleClassName}>{title}</Heading>
        <p className="max-w-md text-sm text-ink-soft">{message}</p>
      </div>
      {onRetry || backTo ? (
        <div className="flex flex-wrap justify-center gap-2.5">
          {onRetry ? (
            <Button
              type="button"
              variant="outline"
              className={buttonClassName}
              onClick={onRetry}
              disabled={retrying}
            >
              <RefreshCw
                aria-hidden="true"
                className={retrying ? 'animate-spin' : undefined}
              />
              {retrying ? 'Reintentando…' : 'Reintentar'}
            </Button>
          ) : null}
          {backTo ? (
            <Button asChild variant="outline" className={buttonClassName}>
              <Link to={backTo.to}>
                <ArrowLeft aria-hidden="true" />
                {backTo.label}
              </Link>
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

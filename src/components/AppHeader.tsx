import { Link } from 'react-router'
import { Brand } from '@/components/Brand'
import { UserMenu } from '@/features/auth/UserMenu'
import { cn } from '@/lib/utils'

interface AppHeaderProps {
  maxWidth?: '5xl' | '6xl'
  className?: string
}

const MAX_WIDTH_CLASS: Record<NonNullable<AppHeaderProps['maxWidth']>, string> = {
  '5xl': 'max-w-5xl',
  '6xl': 'max-w-6xl lg:px-8',
}

/** Cabecera común de la app autenticada: marca y menú de usuario. */
export function AppHeader({ maxWidth = '5xl', className }: AppHeaderProps) {
  return (
    <header
      className={cn(
        'border-b border-gold-dark/15 bg-parchment-light/60',
        className,
      )}
    >
      <div
        className={cn(
          'mx-auto flex w-full items-center justify-between gap-3 px-4 py-3 sm:px-6',
          MAX_WIDTH_CLASS[maxWidth],
        )}
      >
        <Link to="/" className="focus-ring rounded-md" aria-label="EstimaMus, Mis salas">
          <Brand size="sm" />
        </Link>
        <UserMenu />
      </div>
    </header>
  )
}

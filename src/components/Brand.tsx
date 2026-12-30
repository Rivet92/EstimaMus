import { cn } from '@/lib/utils'

interface BrandProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const TEXT_SIZE_CLASS: Record<NonNullable<BrandProps['size']>, string> = {
  sm: 'text-xl',
  md: 'text-2xl',
  lg: 'text-3xl sm:text-4xl',
}

const COIN_WIDTH_CLASS: Record<NonNullable<BrandProps['size']>, string> = {
  sm: 'w-5',
  md: 'w-6',
  lg: 'w-8',
}

const COIN_IMAGE_PATH = '/brand-coin.webp'
const COIN_IMAGE_SIZE = 512

/** Marca de EstimaMus: la moneda de oros del favicon y el nombre en tipografía de display. */
export function Brand({ size = 'md', className }: BrandProps) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <img
        src={COIN_IMAGE_PATH}
        alt=""
        aria-hidden="true"
        width={COIN_IMAGE_SIZE}
        height={COIN_IMAGE_SIZE}
        className={cn('aspect-square h-auto shrink-0 drop-shadow-sm', COIN_WIDTH_CLASS[size])}
      />
      <span
        className={cn(
          'font-display font-semibold tracking-tight text-ink',
          TEXT_SIZE_CLASS[size],
        )}
      >
        EstimaMus
      </span>
    </span>
  )
}

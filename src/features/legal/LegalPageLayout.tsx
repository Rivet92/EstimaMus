import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { AppTooltip } from '@/components/AppTooltip'
import { Brand } from '@/components/Brand'
import { Button } from '@/components/ui/button'
import { AppearanceMenu } from '@/features/appearance/AppearanceMenu'
import { formatLegalDate, legalConfig } from '@/config/legal'
import { LegalFooter } from './LegalFooter'
import { LEGAL_LINKS } from './legalLinks'
import { usePageMeta } from '@/lib/usePageMeta'

interface LegalPageLayoutProps {
  title: string
  children: ReactNode
}

/** Estructura común de las páginas legales públicas. */
export function LegalPageLayout({ title, children }: LegalPageLayoutProps) {
  usePageMeta({ title: `${title} · EstimaMus` })
  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-hidden">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <Link to="/" className="focus-ring rounded-md" aria-label="Volver a la portada de EstimaMus">
          <Brand size="md" />
        </Link>
        <AppearanceMenu />
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 pb-14 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <AppTooltip content="Volver a la pantalla principal">
            <Button
              asChild
              variant="outline"
              size="icon"
              className="size-8 shrink-0 rounded-full bg-card"
              aria-label="Volver a la pantalla principal"
            >
              <Link to="/">
                <ArrowLeft aria-hidden="true" className="size-4" />
              </Link>
            </Button>
          </AppTooltip>

          <nav aria-label="Páginas legales" className="flex flex-wrap gap-2">
            {LEGAL_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  [
                    'focus-ring rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                    isActive
                      ? 'bg-card text-ink ring-1 ring-gold-dark/30'
                      : 'text-ink-soft hover:bg-card/60 hover:text-ink',
                  ].join(' ')
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <header className="flex flex-col gap-2">
          <h1 className="font-display text-3xl leading-tight font-semibold text-ink sm:text-4xl">
            {title}
          </h1>
          <p className="text-xs text-ink-soft">
            Última actualización: {formatLegalDate(legalConfig.lastUpdated)}
          </p>
        </header>

        <article className="flex flex-col gap-8 rounded-2xl border border-gold-dark/20 bg-card/70 p-5 text-sm leading-relaxed text-ink-soft sm:p-7">
          {children}
        </article>
      </main>

      <LegalFooter />
    </div>
  )
}

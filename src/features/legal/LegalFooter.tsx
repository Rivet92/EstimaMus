import { Link } from 'react-router'
import { legalConfig } from '@/config/legal'
import { LEGAL_LINKS } from './legalLinks'

/** Pie con los enlaces a las páginas legales públicas. */
export function LegalFooter() {
  return (
    <footer className="border-t border-gold-dark/15 py-6">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-2 px-4 text-center text-xs text-ink-soft sm:px-6 lg:px-8">
        <nav aria-label="Información legal" className="flex flex-wrap justify-center gap-x-4 gap-y-1">
          {LEGAL_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="focus-ring rounded-md underline-offset-4 hover:text-ink hover:underline"
            >
              {link.label}
            </Link>
          ))}
          <a
            href={`mailto:${legalConfig.contactEmail}`}
            className="focus-ring rounded-md underline-offset-4 hover:text-ink hover:underline"
            aria-label={`Contacto: ${legalConfig.contactEmail}`}
          >
            Contacto
          </a>
          <a
            href="https://github.com/rivet92/EstimaMus"
            target="_blank"
            rel="noopener noreferrer"
            className="focus-ring rounded-md underline-offset-4 hover:text-ink hover:underline"
            aria-label="Repositorio de EstimaMus en GitHub (se abre en una pestaña nueva)"
          >
            GitHub
          </a>
        </nav>
        <p>EstimaMus · Planning Mus, porque no sabemos jugar a poker</p>
      </div>
    </footer>
  )
}

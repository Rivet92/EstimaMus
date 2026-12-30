import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactElement } from 'react'
import { TooltipProvider } from '@/components/ui/tooltip'
import type * as LegalConfigModule from '@/config/legal'
import type { LegalConfig } from '@/config/legal'
import { CookiePolicyPage } from './CookiePolicyPage'
import { LegalFooter } from './LegalFooter'
import { LegalNoticePage } from './LegalNoticePage'
import { PrivacyPolicyPage } from './PrivacyPolicyPage'
import { TermsPage } from './TermsPage'

const INDIVIDUAL_CONFIG: LegalConfig = {
  entityType: 'individual',
  name: 'Ana Pérez',
  taxId: '12345678Z',
  address: 'Calle Ejemplo 1, 28001 Madrid',
  email: 'privacidad@example.com',
  contactEmail: 'contacto@example.com',
  phone: null,
  registryData: null,
  lastUpdated: '2026-12-29',
  termsVersion: '2026-12-29',
  analyticsToken: null,
  demoMode: false,
}

const COMPANY_CONFIG: LegalConfig = {
  ...INDIVIDUAL_CONFIG,
  entityType: 'company',
  name: 'EstimaMus Studio S. L.',
  taxId: 'B12345678',
  registryData: 'Inscrita en el Registro Mercantil de Madrid, Tomo 1, Folio 2, Hoja 3.',
}

const { mockState } = vi.hoisted(() => ({
  mockState: { config: null as LegalConfig | null },
}))

vi.mock('@/config/legal', async (importOriginal) => {
  const actual = await importOriginal<typeof LegalConfigModule>()
  return {
    ...actual,
    get legalConfig() {
      if (!mockState.config) throw new Error('Configuración legal de prueba no definida')
      return mockState.config
    },
  }
})

function renderWithRouter(element: ReactElement): string {
  return renderToStaticMarkup(
    <TooltipProvider>
      <MemoryRouter>{element}</MemoryRouter>
    </TooltipProvider>,
  )
}

describe('páginas legales', () => {
  beforeEach(() => {
    mockState.config = INDIVIDUAL_CONFIG
  })

  it('muestra los datos de persona física con las etiquetas Titular y NIF', () => {
    const html = renderWithRouter(<LegalNoticePage />)

    expect(html).toContain('Titular')
    expect(html).toContain('NIF')
    expect(html).toContain('Ana Pérez')
    expect(html).toContain('12345678Z')
    expect(html).not.toContain('Datos registrales')
    expect(html).not.toContain('Razón social')
  })

  it('omite NIF y domicilio cuando no están configurados', () => {
    mockState.config = { ...INDIVIDUAL_CONFIG, taxId: null, address: null }
    const html = renderWithRouter(<LegalNoticePage />)

    expect(html).toContain('Titular')
    expect(html).toContain('Ana Pérez')
    expect(html).toContain('privacidad@example.com')
    expect(html).not.toContain('NIF')
    expect(html).not.toContain('Domicilio')
  })

  it('el botón de volver a la pantalla principal está antes de las píldoras legales', () => {
    const html = renderWithRouter(<LegalNoticePage />)
    const backIndex = html.indexOf('aria-label="Volver a la pantalla principal"')
    const navIndex = html.indexOf('Aviso legal')

    expect(backIndex).toBeGreaterThan(-1)
    expect(html).toContain('href="/"')
    expect(navIndex).toBeGreaterThan(backIndex)
  })

  it('muestra los datos de empresa con Razón social, CIF y datos registrales', () => {
    mockState.config = COMPANY_CONFIG
    const html = renderWithRouter(<LegalNoticePage />)

    expect(html).toContain('Razón social')
    expect(html).toContain('CIF')
    expect(html).toContain('EstimaMus Studio S. L.')
    expect(html).toContain('B12345678')
    expect(html).toContain('Datos registrales')
    expect(html).toContain('Registro Mercantil de Madrid')
    expect(html).not.toContain('Titular')
  })

  it('lista las claves de almacenamiento en la política de cookies', () => {
    const html = renderWithRouter(<CookiePolicyPage />)

    expect(html).toContain('sb-&lt;proyecto&gt;-auth-token')
    expect(html).toContain('estimamus.theme')
    expect(html).toContain('estimamus.cardStyle')
    expect(html).toContain('estimamus:auth-next')
    expect(html).toContain('localStorage')
    expect(html).toContain('sessionStorage')
    expect(html).toContain('analítica de visitas está desactivada')
    expect(html).not.toContain('Cloudflare Web Analytics.')
  })

  it('menciona Cloudflare solo cuando la analítica está activada', () => {
    mockState.config = { ...INDIVIDUAL_CONFIG, analyticsToken: 'token-de-prueba' }

    const cookiesHtml = renderWithRouter(<CookiePolicyPage />)
    const privacyHtml = renderWithRouter(<PrivacyPolicyPage />)

    expect(cookiesHtml).toContain('Cloudflare Web Analytics.')
    expect(cookiesHtml).toContain('static.cloudflareinsights.com')
    expect(privacyHtml).toContain('Cloudflare Inc.')
    expect(privacyHtml).toContain('Cloudflare Web Analytics')
  })

  it('enumera los derechos y la AEPD en la política de privacidad', () => {
    const html = renderWithRouter(<PrivacyPolicyPage />)

    expect(html).toContain('Responsable del tratamiento')
    expect(html).toContain('Ana Pérez')
    expect(html).toContain('www.aepd.es')
    expect(html).toContain('14 años')
    expect(html).not.toContain('Cloudflare')
  })

  it('incluye la versión vigente de los términos', () => {
    const html = renderWithRouter(<TermsPage />)
    expect(html).toContain('2026-12-29')
    expect(html).toContain('Términos de uso')
  })

  it('muestra el aviso de demo personal solo cuando está activado', () => {
    const noticeWithoutDemo = renderWithRouter(<LegalNoticePage />)
    const termsWithoutDemo = renderWithRouter(<TermsPage />)

    expect(noticeWithoutDemo).not.toContain('Naturaleza y alcance del servicio')
    expect(termsWithoutDemo).not.toContain('demostración personal')

    mockState.config = { ...INDIVIDUAL_CONFIG, demoMode: true }
    const noticeWithDemo = renderWithRouter(<LegalNoticePage />)
    const termsWithDemo = renderWithRouter(<TermsPage />)

    expect(noticeWithDemo).toContain('Naturaleza y alcance del servicio')
    expect(noticeWithDemo).toContain('proyecto personal desarrollado con fines demostrativos')
    expect(noticeWithDemo).toContain('desplegar tu propia instancia')
    expect(termsWithDemo).toContain('demostración personal')
    expect(termsWithDemo).toContain('href="/aviso-legal"')
  })

  it('el pie enlaza con las cuatro páginas legales', () => {
    const html = renderWithRouter(<LegalFooter />)

    expect(html).toContain('href="/aviso-legal"')
    expect(html).toContain('href="/privacidad"')
    expect(html).toContain('href="/cookies"')
    expect(html).toContain('href="/terminos"')
    expect(html).toContain('href="https://github.com/rivet92/EstimaMus"')
    expect(html).toContain('href="mailto:contacto@example.com"')
    expect(html).toContain('EstimaMus · Planning Mus')
  })
})

import { describe, expect, it } from 'vitest'
import {
  formatLegalDate,
  getEntityRoleLabel,
  getTaxIdLabel,
  isAnalyticsEnabled,
  parseLegalConfig,
  type LegalEnv,
} from './legal'

const BASE_ENV: LegalEnv = {
  VITE_LEGAL_ENTITY_TYPE: 'individual',
  VITE_LEGAL_NAME: 'Ana Pérez',
  VITE_LEGAL_EMAIL: 'privacidad@example.com',
  VITE_LEGAL_LAST_UPDATED: '2026-12-29',
  VITE_LEGAL_TERMS_VERSION: '2026-12-29',
}

const COMPANY_ENV: LegalEnv = {
  ...BASE_ENV,
  VITE_LEGAL_ENTITY_TYPE: 'company',
  VITE_LEGAL_NAME: 'EstimaMus Studio S. L.',
  VITE_LEGAL_TAX_ID: 'B12345678',
  VITE_LEGAL_REGISTRY_DATA: 'Inscrita en el Registro Mercantil de Madrid, Tomo 1, Folio 2, Hoja 3.',
}

describe('parseLegalConfig', () => {
  it('acepta una persona física solo con nombre y correo', () => {
    const config = parseLegalConfig(BASE_ENV)

    expect(config).toEqual({
      entityType: 'individual',
      name: 'Ana Pérez',
      taxId: null,
      address: null,
      email: 'privacidad@example.com',
      contactEmail: 'privacidad@example.com',
      phone: null,
      registryData: null,
      lastUpdated: '2026-12-29',
      termsVersion: '2026-12-29',
      analyticsToken: null,
      demoMode: false,
    })
  })

  it('conserva NIF, domicilio y teléfono si se informan', () => {
    const config = parseLegalConfig({
      ...BASE_ENV,
      VITE_LEGAL_TAX_ID: ' 12345678Z ',
      VITE_LEGAL_ADDRESS: ' Calle Ejemplo 1, 28001 Madrid, España ',
      VITE_LEGAL_PHONE: ' 600 000 000 ',
      VITE_CF_ANALYTICS_TOKEN: ' token-123 ',
    })

    expect(config.taxId).toBe('12345678Z')
    expect(config.address).toBe('Calle Ejemplo 1, 28001 Madrid, España')
    expect(config.phone).toBe('600 000 000')
    expect(config.analyticsToken).toBe('token-123')
    expect(isAnalyticsEnabled(config)).toBe(true)
  })

  it('acepta una empresa con datos registrales', () => {
    const config = parseLegalConfig(COMPANY_ENV)

    expect(config.entityType).toBe('company')
    expect(config.name).toBe('EstimaMus Studio S. L.')
    expect(config.registryData).toBe(COMPANY_ENV.VITE_LEGAL_REGISTRY_DATA)
  })

  it('permite una empresa sin datos registrales, NIF ni domicilio', () => {
    const config = parseLegalConfig({
      ...BASE_ENV,
      VITE_LEGAL_ENTITY_TYPE: 'company',
      VITE_LEGAL_NAME: 'EstimaMus Studio S. L.',
    })

    expect(config.taxId).toBeNull()
    expect(config.address).toBeNull()
    expect(config.registryData).toBeNull()
  })

  it('recorta espacios y convierte opcionales vacíos en null', () => {
    const config = parseLegalConfig({
      ...BASE_ENV,
      VITE_LEGAL_NAME: '  Ana Pérez  ',
      VITE_LEGAL_TAX_ID: '   ',
      VITE_LEGAL_ADDRESS: '   ',
      VITE_LEGAL_PHONE: '',
      VITE_LEGAL_REGISTRY_DATA: '',
      VITE_CF_ANALYTICS_TOKEN: '',
    })

    expect(config.name).toBe('Ana Pérez')
    expect(config.taxId).toBeNull()
    expect(config.address).toBeNull()
    expect(config.phone).toBeNull()
    expect(config.registryData).toBeNull()
    expect(config.analyticsToken).toBeNull()
    expect(isAnalyticsEnabled(config)).toBe(false)
  })

  it('ignora los datos registrales en una persona física', () => {
    const config = parseLegalConfig({ ...BASE_ENV, VITE_LEGAL_REGISTRY_DATA: 'No aplica' })
    expect(config.registryData).toBeNull()
  })

  it('enumera las variables obligatorias ausentes', () => {
    expect(() => parseLegalConfig({})).toThrow(
      /VITE_LEGAL_ENTITY_TYPE.*VITE_LEGAL_NAME.*VITE_LEGAL_EMAIL.*VITE_LEGAL_LAST_UPDATED.*VITE_LEGAL_TERMS_VERSION/,
    )
  })

  it('rechaza un tipo de titular inválido', () => {
    expect(() =>
      parseLegalConfig({ ...BASE_ENV, VITE_LEGAL_ENTITY_TYPE: 'autonomo' }),
    ).toThrow(/VITE_LEGAL_ENTITY_TYPE/)
  })

  it('rechaza un email inválido', () => {
    expect(() => parseLegalConfig({ ...BASE_ENV, VITE_LEGAL_EMAIL: 'no-es-un-email' })).toThrow(
      /VITE_LEGAL_EMAIL/,
    )
  })

  it('usa VITE_CONTACT_EMAIL si se define y si no, cae al email legal', () => {
    expect(
      parseLegalConfig({ ...BASE_ENV, VITE_CONTACT_EMAIL: '  contacto@example.com  ' })
        .contactEmail,
    ).toBe('contacto@example.com')
    expect(parseLegalConfig({ ...BASE_ENV, VITE_CONTACT_EMAIL: '   ' }).contactEmail).toBe(
      'privacidad@example.com',
    )
  })

  it('rechaza un VITE_CONTACT_EMAIL inválido', () => {
    expect(() =>
      parseLegalConfig({ ...BASE_ENV, VITE_CONTACT_EMAIL: 'no-es-un-email' }),
    ).toThrow(/VITE_CONTACT_EMAIL/)
  })

  it('interpreta VITE_LEGAL_DEMO_MODE y exige un booleano válido', () => {
    expect(parseLegalConfig(BASE_ENV).demoMode).toBe(false)
    expect(parseLegalConfig({ ...BASE_ENV, VITE_LEGAL_DEMO_MODE: 'true' }).demoMode).toBe(true)
    expect(parseLegalConfig({ ...BASE_ENV, VITE_LEGAL_DEMO_MODE: ' TRUE ' }).demoMode).toBe(true)
    expect(parseLegalConfig({ ...BASE_ENV, VITE_LEGAL_DEMO_MODE: '1' }).demoMode).toBe(true)
    expect(parseLegalConfig({ ...BASE_ENV, VITE_LEGAL_DEMO_MODE: 'false' }).demoMode).toBe(false)
    expect(() =>
      parseLegalConfig({ ...BASE_ENV, VITE_LEGAL_DEMO_MODE: 'quizá' }),
    ).toThrow(/VITE_LEGAL_DEMO_MODE/)
  })

  it('rechaza fechas inválidas o con formato incorrecto', () => {
    expect(() => parseLegalConfig({ ...BASE_ENV, VITE_LEGAL_LAST_UPDATED: '2026-02-30' })).toThrow(
      /VITE_LEGAL_LAST_UPDATED/,
    )
    expect(() => parseLegalConfig({ ...BASE_ENV, VITE_LEGAL_LAST_UPDATED: '29/12/2026' })).toThrow(
      /VITE_LEGAL_LAST_UPDATED/,
    )
  })

  it('rechaza una versión de términos con formato inválido', () => {
    expect(() =>
      parseLegalConfig({ ...BASE_ENV, VITE_LEGAL_TERMS_VERSION: 'versión 1' }),
    ).toThrow(/VITE_LEGAL_TERMS_VERSION/)
  })

  it('no incluye valores en el mensaje de error', () => {
    const secret = 'valor-sensible@example.com'
    try {
      parseLegalConfig({ ...BASE_ENV, VITE_LEGAL_EMAIL: secret, VITE_LEGAL_NAME: '' })
      expect.unreachable('Debió lanzar un error')
    } catch (error) {
      expect(error).toBeInstanceOf(Error)
      expect((error as Error).message).not.toContain(secret)
    }
  })
})

describe('helpers legales', () => {
  it('elige las etiquetas según el tipo de titular', () => {
    expect(getEntityRoleLabel({ entityType: 'individual' })).toBe('Titular')
    expect(getEntityRoleLabel({ entityType: 'company' })).toBe('Razón social')
    expect(getTaxIdLabel({ entityType: 'individual' })).toBe('NIF')
    expect(getTaxIdLabel({ entityType: 'company' })).toBe('CIF')
  })

  it('detecta si la analítica está activada', () => {
    expect(isAnalyticsEnabled({ analyticsToken: null })).toBe(false)
    expect(isAnalyticsEnabled({ analyticsToken: 'token' })).toBe(true)
  })

  it('formatea la fecha legal en español', () => {
    expect(formatLegalDate('2026-12-29')).toBe('29 de diciembre de 2026')
  })
})

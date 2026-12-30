export type LegalEntityType = 'individual' | 'company'

export interface LegalConfig {
  entityType: LegalEntityType
  name: string
  taxId: string | null
  address: string | null
  email: string
  /** Email público de contacto; si no se define `VITE_CONTACT_EMAIL`, usa `email`. */
  contactEmail: string
  phone: string | null
  registryData: string | null
  lastUpdated: string
  termsVersion: string
  analyticsToken: string | null
  /** Muestra el aviso de que esta instancia es una demo personal. */
  demoMode: boolean
}

export type LegalEnvKey =
  | 'VITE_LEGAL_ENTITY_TYPE'
  | 'VITE_LEGAL_NAME'
  | 'VITE_LEGAL_TAX_ID'
  | 'VITE_LEGAL_ADDRESS'
  | 'VITE_LEGAL_EMAIL'
  | 'VITE_CONTACT_EMAIL'
  | 'VITE_LEGAL_PHONE'
  | 'VITE_LEGAL_REGISTRY_DATA'
  | 'VITE_LEGAL_LAST_UPDATED'
  | 'VITE_LEGAL_TERMS_VERSION'
  | 'VITE_LEGAL_DEMO_MODE'
  | 'VITE_CF_ANALYTICS_TOKEN'

export type LegalEnv = { [K in LegalEnvKey]?: string | undefined }

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const TERMS_VERSION_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$/

const LEGAL_DATE_FORMATTER = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

function readTrimmed(value: string | undefined): string {
  return (value ?? '').trim()
}

function isValidIsoDate(value: string): boolean {
  const match = ISO_DATE_PATTERN.exec(value)
  if (!match) return false

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

function parseEntityType(value: string, problems: string[]): LegalEntityType | null {
  if (value === 'individual' || value === 'company') return value
  problems.push(
    value === ''
      ? 'falta VITE_LEGAL_ENTITY_TYPE'
      : 'VITE_LEGAL_ENTITY_TYPE debe ser "individual" o "company"',
  )
  return null
}

/**
 * Valida y normaliza la configuración del titular de las páginas legales.
 * Lanza un error con las variables afectadas si falta algún dato obligatorio.
 */
export function parseLegalConfig(env: LegalEnv): LegalConfig {
  const problems: string[] = []

  const rawEntityType = readTrimmed(env.VITE_LEGAL_ENTITY_TYPE)
  const entityType = parseEntityType(rawEntityType, problems)

  const name = readTrimmed(env.VITE_LEGAL_NAME)
  if (name === '') problems.push('falta VITE_LEGAL_NAME')

  const taxId = readTrimmed(env.VITE_LEGAL_TAX_ID) || null
  const address = readTrimmed(env.VITE_LEGAL_ADDRESS) || null

  const email = readTrimmed(env.VITE_LEGAL_EMAIL)
  if (email === '') {
    problems.push('falta VITE_LEGAL_EMAIL')
  } else if (!EMAIL_PATTERN.test(email)) {
    problems.push('VITE_LEGAL_EMAIL no tiene un formato válido')
  }

  const rawContactEmail = readTrimmed(env.VITE_CONTACT_EMAIL)
  if (rawContactEmail !== '' && !EMAIL_PATTERN.test(rawContactEmail)) {
    problems.push('VITE_CONTACT_EMAIL no tiene un formato válido')
  }
  const contactEmail = rawContactEmail || email

  const phone = readTrimmed(env.VITE_LEGAL_PHONE) || null

  const rawRegistryData = readTrimmed(env.VITE_LEGAL_REGISTRY_DATA)
  const registryData =
    entityType === 'company' && rawRegistryData !== '' ? rawRegistryData : null

  const lastUpdated = readTrimmed(env.VITE_LEGAL_LAST_UPDATED)
  if (lastUpdated === '') {
    problems.push('falta VITE_LEGAL_LAST_UPDATED')
  } else if (!isValidIsoDate(lastUpdated)) {
    problems.push('VITE_LEGAL_LAST_UPDATED debe tener una fecha ISO válida (YYYY-MM-DD)')
  }

  const termsVersion = readTrimmed(env.VITE_LEGAL_TERMS_VERSION)
  if (termsVersion === '') {
    problems.push('falta VITE_LEGAL_TERMS_VERSION')
  } else if (!TERMS_VERSION_PATTERN.test(termsVersion)) {
    problems.push('VITE_LEGAL_TERMS_VERSION no tiene un formato válido')
  }

  const rawDemoMode = readTrimmed(env.VITE_LEGAL_DEMO_MODE).toLowerCase()
  let demoMode = false
  if (rawDemoMode !== '') {
    if (rawDemoMode === 'true' || rawDemoMode === '1') {
      demoMode = true
    } else if (rawDemoMode !== 'false' && rawDemoMode !== '0') {
      problems.push('VITE_LEGAL_DEMO_MODE debe ser "true" o "false"')
    }
  }

  const analyticsToken = readTrimmed(env.VITE_CF_ANALYTICS_TOKEN) || null

  if (problems.length > 0 || entityType === null) {
    throw new Error(`Configuración legal incompleta o inválida: ${problems.join('; ')}.`)
  }

  return {
    entityType,
    name,
    taxId,
    address,
    email,
    contactEmail,
    phone,
    registryData,
    lastUpdated,
    termsVersion,
    analyticsToken,
    demoMode,
  }
}

export function getEntityRoleLabel(config: Pick<LegalConfig, 'entityType'>): string {
  return config.entityType === 'company' ? 'Razón social' : 'Titular'
}

export function getTaxIdLabel(config: Pick<LegalConfig, 'entityType'>): string {
  return config.entityType === 'company' ? 'CIF' : 'NIF'
}

export function isAnalyticsEnabled(config: Pick<LegalConfig, 'analyticsToken'>): boolean {
  return config.analyticsToken !== null
}

export function formatLegalDate(isoDate: string): string {
  const match = ISO_DATE_PATTERN.exec(isoDate)
  if (!match) return isoDate

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  return LEGAL_DATE_FORMATTER.format(new Date(Date.UTC(year, month - 1, day)))
}

export const legalConfig: LegalConfig = parseLegalConfig(import.meta.env)

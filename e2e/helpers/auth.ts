import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { expect, type Browser, type Locator, type Page } from '@playwright/test'
import { createClient, type Session } from '@supabase/supabase-js'

export interface LocalSupabaseConfig {
  apiUrl: string
  anonKey: string
  serviceRoleKey: string
}

export interface TestUser {
  email: string
  session: Session
}

let cachedConfig: LocalSupabaseConfig | null = null

/** Lee las credenciales del Supabase local arrancado (o de variables E2E_SUPABASE_*). */
export function getLocalSupabaseConfig(): LocalSupabaseConfig {
  if (cachedConfig) return cachedConfig

  const apiUrl = process.env.E2E_SUPABASE_URL
  const anonKey = process.env.E2E_SUPABASE_ANON_KEY
  const serviceRoleKey = process.env.E2E_SUPABASE_SERVICE_ROLE_KEY
  if (apiUrl && anonKey && serviceRoleKey) {
    cachedConfig = { apiUrl, anonKey, serviceRoleKey }
    return cachedConfig
  }

  let output: string
  try {
    output = execFileSync('npx', ['supabase', 'status', '-o', 'env'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
  } catch {
    throw new Error(
      'No se pudieron leer las credenciales de Supabase local. Arranca `npx supabase start` o define E2E_SUPABASE_URL, E2E_SUPABASE_ANON_KEY y E2E_SUPABASE_SERVICE_ROLE_KEY.',
    )
  }

  const values: Record<string, string> = {}
  for (const line of output.split('\n')) {
    const match = /^([A-Z0-9_]+)="(.*)"$/.exec(line.trim())
    if (match?.[1] && match[2] !== undefined) values[match[1]] = match[2]
  }

  const parsedApiUrl = values.API_URL
  const parsedAnonKey = values.ANON_KEY
  const parsedServiceRoleKey = values.SERVICE_ROLE_KEY
  if (!parsedApiUrl || !parsedAnonKey || !parsedServiceRoleKey) {
    throw new Error('La salida de `supabase status -o env` no incluye API_URL, ANON_KEY y SERVICE_ROLE_KEY.')
  }

  cachedConfig = {
    apiUrl: parsedApiUrl,
    anonKey: parsedAnonKey,
    serviceRoleKey: parsedServiceRoleKey,
  }
  return cachedConfig
}

/**
 * Crea una cuenta confirmada por la API admin y obtiene una sesión válida.
 * El login por email está desactivado en la app, así que se usa un enlace
 * mágico generado por admin y se canjea con verifyOtp (sin enviar correo).
 */
export async function createTestUser(fullName: string): Promise<TestUser> {
  const { apiUrl, anonKey, serviceRoleKey } = getLocalSupabaseConfig()
  const suffix = randomUUID().slice(0, 8)
  const email = `e2e-${suffix}@example.com`

  const admin = createClient(apiUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { error: createError } = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  })
  if (createError) {
    throw new Error(`No se pudo crear el usuario E2E: ${createError.message}`)
  }

  const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email,
  })
  if (linkError || !linkData.properties?.hashed_token) {
    throw new Error(
      `No se pudo generar el enlace de acceso E2E: ${linkError?.message ?? 'sin token'}`,
    )
  }

  const client = createClient(apiUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error: verifyError } = await client.auth.verifyOtp({
    type: 'magiclink',
    token_hash: linkData.properties.hashed_token,
  })
  if (verifyError || !data.session) {
    throw new Error(
      `No se pudo iniciar sesión con el usuario E2E: ${verifyError?.message ?? 'sin sesión'}`,
    )
  }

  return { email, session: data.session }
}

function getAuthStorageKey(apiUrl: string): string {
  const hostname = new URL(apiUrl).hostname
  return `sb-${hostname.split('.')[0]}-auth-token`
}

/** Abre un contexto con la sesión de Supabase ya inyectada en localStorage. */
export async function newAuthenticatedPage(browser: Browser, user: TestUser): Promise<Page> {
  const { apiUrl } = getLocalSupabaseConfig()
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    baseURL: 'http://127.0.0.1:4173',
  })
  const storageKey = getAuthStorageKey(apiUrl)
  const session = JSON.stringify(user.session)
  await context.addInitScript(
    ({ key, value }) => {
      try {
        window.localStorage.setItem(key, value)
      } catch {
        // localStorage no está disponible en documentos sin origen.
      }
    },
    { key: storageKey, value: session },
  )
  const page = await context.newPage()
  return page
}

/**
 * Espera a que la página esté lista o a que aparezca el diálogo de términos.
 * Si aparece, marca la casilla, acepta y espera al elemento listo.
 */
export async function dismissTermsOrWaitFor(page: Page, ready: Locator): Promise<void> {
  const accept = page.getByRole('button', { name: 'Aceptar y continuar' })
  const waitAccept = accept
    .waitFor({ state: 'visible', timeout: 20_000 })
    .then(() => true)
    .catch(() => false)
  const waitReady = ready
    .waitFor({ state: 'visible', timeout: 20_000 })
    .then(() => true)
    .catch(() => false)

  await Promise.race([waitAccept, waitReady])

  if (await accept.isVisible()) {
    const checkbox = page.getByRole('checkbox').first()
    await checkbox.check()
    await accept.click()
    await expect(accept).toBeHidden({ timeout: 15_000 })
  }

  await expect(ready).toBeVisible({ timeout: 20_000 })
}

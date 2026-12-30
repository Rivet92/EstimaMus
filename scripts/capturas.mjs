/* global window, document */
// Genera las capturas de docs/capturas/ en tema claro y oscuro.
// Requisitos: Supabase local arrancado con migraciones aplicadas y `npm run build` previo.
// Uso: npm run docs:screenshots
import { execFileSync, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import process from 'node:process'
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import sharp from 'sharp'

const APP_URL = 'http://127.0.0.1:4173'
const OUT_DIR = 'docs/capturas'
const THEMES = [
  { id: 'claro', value: 'light' },
  { id: 'oscuro', value: 'dark' },
]

function readLocalSupabase() {
  let output
  try {
    output = execFileSync('npx', ['supabase', 'status', '-o', 'env'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
  } catch {
    throw new Error('Supabase local no está arrancado. Ejecuta `npm run db:start`.')
  }
  const values = {}
  for (const line of output.split('\n')) {
    const match = /^([A-Z0-9_]+)="(.*)"$/.exec(line.trim())
    if (match?.[1] && match[2] !== undefined) values[match[1]] = match[2]
  }
  if (!values.API_URL || !values.ANON_KEY || !values.SERVICE_ROLE_KEY) {
    throw new Error('No se pudieron leer API_URL/ANON_KEY/SERVICE_ROLE_KEY de Supabase local.')
  }
  return { apiUrl: values.API_URL, anonKey: values.ANON_KEY, serviceRoleKey: values.SERVICE_ROLE_KEY }
}

async function waitForServer(url, timeoutMs = 30_000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const response = await fetch(url)
      if (response.ok) return true
    } catch {
      // Aún arrancando.
    }
    await new Promise((resolve) => setTimeout(resolve, 300))
  }
  return false
}

async function ensurePreviewServer() {
  if (await waitForServer(APP_URL, 1_000)) return null
  const child = spawn(
    process.platform === 'win32' ? 'npm.cmd' : 'npm',
    ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173'],
    { stdio: 'ignore' },
  )
  if (!(await waitForServer(APP_URL, 30_000))) {
    child.kill()
    throw new Error('No arrancó `npm run preview` en http://127.0.0.1:4173.')
  }
  return child
}

async function createUser(config, fullName) {
  const email = `captura-${randomUUID().slice(0, 8)}@example.com`
  const admin = createClient(config.apiUrl, config.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { error: createError } = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  })
  if (createError) throw new Error(`No se pudo crear el usuario: ${createError.message}`)

  const { data: link, error: linkError } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email,
  })
  if (linkError || !link.properties?.hashed_token) {
    throw new Error(`No se pudo generar el enlace mágico: ${linkError?.message ?? 'sin token'}`)
  }
  const anon = createClient(config.apiUrl, config.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error: verifyError } = await anon.auth.verifyOtp({
    type: 'magiclink',
    token_hash: link.properties.hashed_token,
  })
  if (verifyError || !data.session) {
    throw new Error(`No se pudo iniciar sesión: ${verifyError?.message ?? 'sin sesión'}`)
  }
  return { email, session: data.session }
}

function authedClient(config, session) {
  const client = createClient(config.apiUrl, config.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  return Promise.resolve(
    client.auth
      .setSession({
        access_token: session.access_token,
        refresh_token: session.refresh_token,
      })
      .then(({ error }) => {
        if (error) throw new Error(`setSession: ${error.message}`)
        return client
      }),
  )
}

function storageKey(config) {
  return `sb-${new URL(config.apiUrl).hostname.split('.')[0]}-auth-token`
}

async function newContext(browser, config, options) {
  const { session = null, theme, viewport, deviceScaleFactor = 1, isMobile = false } = options
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor,
    isMobile,
    hasTouch: isMobile,
    baseURL: APP_URL,
  })
  const key = storageKey(config)
  await context.addInitScript(
    ({ storage, value, selectedTheme }) => {
      try {
        if (value) window.localStorage.setItem(storage, value)
        window.localStorage.setItem('estimamus.theme', selectedTheme)
      } catch {
        // Sin localStorage en documentos sin origen.
      }
    },
    {
      storage: key,
      value: session ? JSON.stringify(session) : null,
      selectedTheme: theme,
    },
  )
  const page = await context.newPage()
  return { context, page }
}

async function dismissTerms(page, readyLocator) {
  const accept = page.getByRole('button', { name: 'Aceptar y continuar' })
  const waitAccept = accept
    .waitFor({ state: 'visible', timeout: 15_000 })
    .then(() => true)
    .catch(() => false)
  const waitReady = readyLocator
    .waitFor({ state: 'visible', timeout: 15_000 })
    .then(() => true)
    .catch(() => false)
  await Promise.race([waitAccept, waitReady])
  if (await accept.isVisible()) {
    await page.getByRole('checkbox').first().check()
    await accept.click()
    await accept.waitFor({ state: 'hidden', timeout: 15_000 })
  }
  await readyLocator.waitFor({ state: 'visible', timeout: 15_000 })
}

async function preparePage(page) {
  await page.evaluate(async () => {
    await document.fonts.ready
  })
  await page.waitForFunction(() =>
    Array.from(document.images).every((image) => image.complete && image.naturalWidth > 0),
  )
  await page.waitForTimeout(600)
}

async function saveWebp(page, fileName, options = {}) {
  const png = await page.screenshot({ animations: 'disabled', ...options })
  await sharp(png).webp({ quality: 82 }).toFile(`${OUT_DIR}/${fileName}`)
  console.log(`· ${OUT_DIR}/${fileName}`)
}

async function createDemoRoom(anaClient, brunoClient) {
  const { data: room, error: roomError } = await anaClient.rpc('create_room', {
    p_name: 'Sala de ejemplo',
    p_deck: 'fibonacci',
  })
  if (roomError) throw new Error(`create_room: ${roomError.message}`)

  const { error: joinError } = await brunoClient.rpc('join_room', { p_code: room.code })
  if (joinError) throw new Error(`join_room: ${joinError.message}`)

  const { data: item, error: itemError } = await anaClient.rpc('create_item', {
    p_room_id: room.id,
    p_title: 'Exportar informe en PDF',
    p_description: 'Descargar el listado filtrado en PDF',
  })
  if (itemError) throw new Error(`create_item: ${itemError.message}`)

  const { error: startError } = await anaClient.rpc('start_item', { p_item_id: item.id })
  if (startError) throw new Error(`start_item: ${startError.message}`)

  const { error: anaVoteError } = await anaClient.rpc('cast_vote', {
    p_item_id: item.id,
    p_value: '8',
  })
  if (anaVoteError) throw new Error(`cast_vote Ana: ${anaVoteError.message}`)
  const { error: brunoVoteError } = await brunoClient.rpc('cast_vote', {
    p_item_id: item.id,
    p_value: '5',
  })
  if (brunoVoteError) throw new Error(`cast_vote Bruno: ${brunoVoteError.message}`)

  return { room, item }
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true })
  const config = readLocalSupabase()
  const preview = await ensurePreviewServer()
  const browser = await chromium.launch()

  try {
    const ana = await createUser(config, 'Ana Ejemplo')
    const bruno = await createUser(config, 'Bruno Ejemplo')
    const anaClient = await authedClient(config, ana.session)
    const brunoClient = await authedClient(config, bruno.session)

    // Acepta los términos una sola vez por usuario para que no salga el diálogo.
    for (const person of [ana, bruno]) {
      const { context, page } = await newContext(browser, config, {
        session: person.session,
        theme: 'light',
        viewport: { width: 1280, height: 800 },
      })
      await page.goto('/')
      await dismissTerms(page, page.getByRole('heading', { name: 'Mis salas', exact: true }))
      await context.close()
    }

    for (const theme of THEMES) {
      // Landing pública.
      {
        const { context, page } = await newContext(browser, config, {
          theme: theme.value,
          viewport: { width: 1440, height: 900 },
        })
        await page.goto('/')
        await page.getByRole('heading', { level: 1 }).waitFor({ state: 'visible' })
        await preparePage(page)
        await saveWebp(page, `landing-${theme.id}.webp`)
        await context.close()
      }

      const { room, item } = await createDemoRoom(anaClient, brunoClient)

      // Escritorio: votación.
      const desktop = await newContext(browser, config, {
        session: ana.session,
        theme: theme.value,
        viewport: { width: 1440, height: 900 },
      })
      await desktop.page.goto(`/sala/${room.code}`)
      await dismissTerms(
        desktop.page,
        desktop.page.getByRole('heading', { name: 'Sala de ejemplo', exact: true }),
      )
      await desktop.page
        .getByRole('button', { name: /Seleccionar Carta 8 de oros/ })
        .waitFor({ state: 'visible', timeout: 15_000 })
      await preparePage(desktop.page)
      await saveWebp(desktop.page, `sala-votando-${theme.id}.webp`)

      // Móvil: votación (página completa).
      const mobile = await newContext(browser, config, {
        session: ana.session,
        theme: theme.value,
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
      })
      await mobile.page.goto(`/sala/${room.code}`)
      await mobile.page
        .getByRole('heading', { name: 'Sala de ejemplo', exact: true })
        .waitFor({ state: 'visible', timeout: 15_000 })
      await mobile.page
        .getByRole('button', { name: /Seleccionar Carta 8 de oros/ })
        .waitFor({ state: 'visible', timeout: 15_000 })
      await preparePage(mobile.page)
      await saveWebp(mobile.page, `sala-movil-${theme.id}.webp`, { fullPage: true })
      await mobile.context.close()

      // Revelar y capturar la mesa con estadísticas.
      const { error: revealError } = await anaClient.rpc('reveal_item', {
        p_item_id: item.id,
      })
      if (revealError) throw new Error(`reveal_item: ${revealError.message}`)
      await desktop.page
        .getByRole('heading', { name: 'Resultados de la ronda' })
        .waitFor({ state: 'visible', timeout: 15_000 })
      await preparePage(desktop.page)
      await saveWebp(desktop.page, `sala-revelada-${theme.id}.webp`)
      await desktop.context.close()
    }
  } finally {
    await browser.close()
    preview?.kill()
  }
}

await main()

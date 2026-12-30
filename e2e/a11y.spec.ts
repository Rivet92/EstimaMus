import AxeBuilder from '@axe-core/playwright'
import { test, expect, type Page } from '@playwright/test'
import {
  createTestUser,
  dismissTermsOrWaitFor,
  newAuthenticatedPage,
} from './helpers/auth'

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

async function expectNoAccessibilityViolations(page: Page, context: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze()
  const summary = results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    nodes: violation.nodes.map((node) => `${node.target.join(' ')} :: ${node.html} :: ${node.failureSummary}`),
  }))
  expect(summary, `Violaciones de accesibilidad en ${context}`).toEqual([])
}

test('páginas públicas sin violaciones WCAG A/AA detectables por axe', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expectNoAccessibilityViolations(page, 'landing')

  for (const route of ['/aviso-legal', '/privacidad', '/cookies', '/terminos']) {
    await page.goto(route)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expectNoAccessibilityViolations(page, route)
  }

  await page.goto('/login')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expectNoAccessibilityViolations(page, '/login')
})

test('sala recién creada sin violaciones WCAG A/AA detectables por axe', async ({ browser }) => {
  const user = await createTestUser('Ada Accesibilidad')
  const page = await newAuthenticatedPage(browser, user)
  try {
    await page.goto('/')
    await dismissTermsOrWaitFor(
      page,
      page.getByRole('heading', { name: 'Mis salas', exact: true }),
    )

    await page.getByRole('button', { name: 'Crear sala' }).first().click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Nombre de la sala').fill('Sala accesible')
    await dialog.getByRole('button', { name: 'Crear sala' }).click()
    await expect(page).toHaveURL(/\/sala\/[23456789ABCDEFGHJKMNPQRSTVWXYZ]{8}$/)
    await expect(page.getByRole('heading', { name: 'Sala accesible', exact: true })).toBeVisible()

    await expectNoAccessibilityViolations(page, 'sala vacía')

    await page.getByLabel('Título').fill('Historia accesible')
    await page.getByRole('button', { name: 'Añadir elemento' }).click()
    await expect(page.getByText('Historia accesible').first()).toBeVisible()
    await page.getByRole('button', { name: 'Iniciar', exact: true }).click()
    await expect(
      page.getByRole('button', { name: /Seleccionar Carta 5 de oros/ }),
    ).toBeVisible({ timeout: 15_000 })

    // Espera a que desaparezcan los toasts transitorios antes de auditar la mesa.
    await expect(page.locator('[data-sonner-toast]')).toHaveCount(0, { timeout: 15_000 })
    await expectNoAccessibilityViolations(page, 'sala en votación')

    await page.getByRole('button', { name: /Seleccionar Carta 5 de oros/ }).click()
    await page.getByRole('button', { name: 'Enviar voto', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Cambiar voto', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Revelar cartas', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Resultados de la ronda' })).toBeVisible()
    await expectNoAccessibilityViolations(page, 'sala revelada')

    await page.getByRole('combobox', { name: 'Estimación final' }).click()
    await page.getByRole('option', { name: /^5$/ }).click()
    await page.getByRole('button', { name: 'Aceptar estimación', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Estimados', exact: true })).toBeVisible()
    await expect(page.locator('[data-sonner-toast]')).toHaveCount(0, { timeout: 15_000 })
    await page.getByRole('button', { name: 'Ver historial de rondas de Historia accesible' }).click()
    await expect(page.getByRole('heading', { name: /^Ronda 1/ })).toBeVisible()
    await expectNoAccessibilityViolations(page, 'sala con historial de rondas')
  } finally {
    await page.context().close()
  }
})

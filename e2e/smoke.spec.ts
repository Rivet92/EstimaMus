import { test, expect } from '@playwright/test'
import {
  createTestUser,
  dismissTermsOrWaitFor,
  newAuthenticatedPage,
} from './helpers/auth'

test('dos usuarios crean una sala, votan, revelan y aceptan la estimación', async ({
  browser,
}) => {
  const ana = await createTestUser('Ana E2E')
  const bruno = await createTestUser('Bruno E2E')
  const anaPage = await newAuthenticatedPage(browser, ana)
  const brunoPage = await newAuthenticatedPage(browser, bruno)

  try {
    // Ana entra en «Mis salas» y crea una sala.
    await anaPage.goto('/')
    await dismissTermsOrWaitFor(
      anaPage,
      anaPage.getByRole('heading', { name: 'Mis salas', exact: true }),
    )

    await anaPage.getByRole('button', { name: 'Crear sala' }).first().click()
    const createDialog = anaPage.getByRole('dialog')
    await createDialog.getByLabel('Nombre de la sala').fill('Sala E2E')
    await createDialog.getByRole('button', { name: 'Crear sala' }).click()

    await expect(anaPage).toHaveURL(/\/sala\/[23456789ABCDEFGHJKMNPQRSTVWXYZ]{8}$/)
    await expect(anaPage.getByRole('heading', { name: 'Sala E2E', exact: true })).toBeVisible()
    const code = /\/sala\/([23456789ABCDEFGHJKMNPQRSTVWXYZ]{8})/.exec(anaPage.url())?.[1]
    expect(code).toBeTruthy()

    // Bruno entra con el enlace de invitación.
    await brunoPage.goto(`/sala/${code}`)
    await dismissTermsOrWaitFor(
      brunoPage,
      brunoPage.getByRole('heading', { name: 'Sala E2E', exact: true }),
    )

    // Ana añade un elemento y lo inicia.
    await anaPage.getByLabel('Título').fill('Historia E2E')
    await anaPage.getByRole('button', { name: 'Añadir elemento' }).click()
    await expect(anaPage.getByText('Historia E2E').first()).toBeVisible()
    await anaPage.getByRole('button', { name: 'Iniciar', exact: true }).click()

    // Arrastrar la mano con ratón desplaza el scroll horizontal sin seleccionar carta.
    const hand = anaPage.getByRole('group', { name: 'Cartas disponibles' })
    await expect(hand).toBeVisible()
    await anaPage.waitForFunction(() => {
      const element = document.querySelector('[role="group"][aria-label="Cartas disponibles"]')
      return element instanceof HTMLElement && element.scrollWidth > element.clientWidth
    })
    const handBox = await hand.boundingBox()
    expect(handBox).not.toBeNull()
    if (handBox) {
      const startY = handBox.y + handBox.height / 2
      await anaPage.mouse.move(handBox.x + handBox.width - 40, startY)
      await anaPage.mouse.down()
      await anaPage.mouse.move(handBox.x + 140, startY, { steps: 8 })
      await anaPage.mouse.up()
    }
    await expect
      .poll(() => hand.evaluate((element) => element.scrollLeft))
      .toBeGreaterThan(0)
    expect(await hand.evaluate((element) => getComputedStyle(element).scrollSnapType)).toBe('none')
    await expect(anaPage.locator('button[aria-pressed="true"]')).toHaveCount(0)

    // Bruno selecciona la carta 8 y envía su voto.
    await expect(
      brunoPage.getByRole('button', { name: /Seleccionar Carta 8 de oros/ }),
    ).toBeVisible({ timeout: 15_000 })
    await brunoPage.getByRole('button', { name: /Seleccionar Carta 8 de oros/ }).click()
    await brunoPage.getByRole('button', { name: 'Enviar voto', exact: true }).click()
    await expect(
      brunoPage.getByRole('button', { name: 'Cambiar voto', exact: true }),
    ).toBeVisible()

    // Ana espera a que llegue el voto (Realtime/polling) y revela.
    const revealButton = anaPage.getByRole('button', { name: 'Revelar cartas', exact: true })
    await expect(revealButton).toBeEnabled({ timeout: 15_000 })
    await revealButton.click()

    await expect(
      anaPage.getByRole('heading', { name: 'Resultados de la ronda' }),
    ).toBeVisible()
    await expect(
      brunoPage.getByRole('heading', { name: 'Resultados de la ronda' }),
    ).toBeVisible({ timeout: 15_000 })

    // Ana acepta la estimación 8 y el elemento pasa al historial en ambos.
    await anaPage.getByRole('combobox', { name: 'Estimación final' }).click()
    await anaPage.getByRole('option', { name: /^8$/ }).click()
    await anaPage.getByRole('button', { name: 'Aceptar estimación', exact: true }).click()
    await expect(anaPage.getByText(/Estimación guardada/)).toBeVisible()
    await expect(
      brunoPage.getByRole('heading', { name: 'Estimados', exact: true }),
    ).toBeVisible({ timeout: 15_000 })

    // El historial de rondas del elemento estimado muestra el voto de Bruno.
    await anaPage
      .getByRole('button', { name: 'Ver historial de rondas de Historia E2E' })
      .click()
    await expect(anaPage.getByRole('heading', { name: /^Ronda 1/ })).toBeVisible()
    await expect(
      anaPage.getByRole('region', { name: 'Ronda 1' }).getByText('Bruno E2E'),
    ).toBeVisible()
  } finally {
    await anaPage.context().close()
    await brunoPage.context().close()
  }
})

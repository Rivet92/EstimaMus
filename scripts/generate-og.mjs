// Genera la imagen Open Graph (1200x630) recreando el hero de la portada.
// Uso: npm run generate:og
// Requisitos: Chromium de Playwright (`npx playwright install chromium`).
/* global document */
import { readFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const width = 1200
const height = 630

const FONT_PATH =
  'node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2'
const COIN_PATH = 'public/favicon.png'
const FAN_CARDS = [
  { file: 'oros_005.webp', value: '5' },
  { file: 'oros_013.webp', value: '13' },
  { file: 'oros_034.webp', value: '34' },
  { file: 'oros_interrogante.webp', value: '?' },
  { file: 'oros_pausa_cafe.webp', value: 'coffee' },
]

async function dataUri(file, mime) {
  const buffer = await readFile(file)
  return `data:${mime};base64,${buffer.toString('base64')}`
}

const [font, coin, cards] = await Promise.all([
  dataUri(FONT_PATH, 'font/woff2'),
  dataUri(COIN_PATH, 'image/png'),
  Promise.all(
    FAN_CARDS.map(async (card) => ({
      ...card,
      src: await dataUri(`public/cartas/webp/${card.file}`, 'image/webp'),
    })),
  ),
])

const fanCenter = (cards.length - 1) / 2
const fanHtml = cards
  .map((card, index) => {
    const offset = index - fanCenter
    const depth = offset * offset
    return `<img
      class="fan-card"
      src="${card.src}"
      alt=""
      style="--offset:${offset};--rot:${(offset * 8).toFixed(2)}deg;--depth:${depth};z-index:${cards.length - Math.floor(Math.abs(offset))}"
    />`
  })
  .join('')

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<style>
  @font-face {
    font-family: "Plus Jakarta Sans Variable";
    font-style: normal;
    font-weight: 200 800;
    src: url("${font}") format("woff2-variations");
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    width: ${width}px;
    height: ${height}px;
    overflow: hidden;
  }
  body {
    font-family: "Plus Jakarta Sans Variable", ui-sans-serif, system-ui, sans-serif;
    color: #2a1a13;
    background-color: #f3e4c4;
    background-image:
      radial-gradient(120% 80% at 12% -5%, rgb(255 250 236 / 0.7) 0%, transparent 55%),
      radial-gradient(90% 70% at 96% 4%, rgb(217 164 65 / 0.2) 0%, transparent 58%),
      radial-gradient(120% 90% at 50% 112%, rgb(150 101 31 / 0.18) 0%, transparent 62%),
      repeating-linear-gradient(90deg, rgb(74 48 34 / 0.035) 0, rgb(74 48 34 / 0.035) 1px, transparent 1px, transparent 3px),
      repeating-linear-gradient(0deg, rgb(74 48 34 / 0.028) 0, rgb(74 48 34 / 0.028) 1px, transparent 1px, transparent 3px);
  }
  header {
    display: flex;
    align-items: center;
    height: 78px;
    padding: 0 56px;
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 25px;
    font-weight: 600;
    letter-spacing: -0.02em;
  }
  .brand img {
    width: 26px;
    height: 26px;
    filter: drop-shadow(0 1px 1px rgb(0 0 0 / 0.15));
  }
  main {
    display: grid;
    grid-template-columns: 1.05fr 0.95fr;
    align-items: center;
    gap: 44px;
    height: calc(${height}px - 78px);
    padding: 0 56px 46px;
  }
  .copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 22px;
  }
  h1 {
    margin: 0;
    font-size: 58px;
    line-height: 1.06;
    font-weight: 600;
    letter-spacing: -0.03em;
  }
  .lead {
    margin: 0;
    max-width: 470px;
    font-size: 17px;
    line-height: 1.55;
    color: #4a3022;
  }
  .actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 46px;
    padding: 0 20px;
    border-radius: 10px;
    font-size: 15px;
    font-weight: 600;
    line-height: 1;
  }
  .btn-primary {
    background: #96651f;
    color: #fffaf0;
    box-shadow: 0 1px 2px rgb(0 0 0 / 0.12);
  }
  .btn-primary svg {
    width: 17px;
    height: 17px;
  }
  .btn-secondary {
    background: #f8eed6;
    color: #2a1a13;
    border: 1px solid #a37b3f;
    font-weight: 500;
  }
  .note {
    margin: 0;
    font-size: 12px;
    color: #4a3022;
  }
  .suit-table {
    position: relative;
    isolation: isolate;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 372px;
    padding: 26px;
    overflow: hidden;
    color: #f7eed7;
    border: 2px solid #d9a441;
    border-radius: 22px;
    --suit-main: #a8232a;
    --suit-bg: #7b1b1f;
    --suit-bg-dark: #551216;
    background-color: var(--suit-bg);
    background-image:
      radial-gradient(ellipse 72% 56% at 50% 42%, #a8232ab8 0%, transparent 72%),
      repeating-linear-gradient(45deg, rgb(255 255 255 / 0.045) 0, rgb(255 255 255 / 0.045) 1px, transparent 1px, transparent 16px),
      repeating-linear-gradient(-45deg, rgb(0 0 0 / 0.1) 0, rgb(0 0 0 / 0.1) 1px, transparent 1px, transparent 16px),
      linear-gradient(160deg, var(--suit-main) 0%, var(--suit-bg) 46%, var(--suit-bg-dark) 100%);
    box-shadow:
      inset 0 0 0 4px var(--suit-bg-dark),
      inset 0 0 0 6px #d9a441e0,
      inset 0 0 48px rgb(0 0 0 / 0.35),
      0 24px 48px -28px rgb(0 0 0 / 0.6);
  }
  .fan {
    position: relative;
    width: 100%;
    max-width: 440px;
    height: 248px;
  }
  .fan-card {
    position: absolute;
    bottom: 14px;
    left: 50%;
    width: 136px;
    height: auto;
    border-radius: 6px;
    transform-origin: 50% 125%;
    transform:
      translateX(calc(-50% + var(--offset) * 46px))
      translateY(calc(var(--depth) * 4px))
      rotate(var(--rot));
    filter: drop-shadow(0 18px 16px rgb(0 0 0 / 0.55));
  }
</style>
</head>
<body>
  <header>
    <span class="brand"><img src="${coin}" alt="" />EstimaMus</span>
  </header>
  <main>
    <section class="copy">
      <h1>Estimad en equipo,<br />sin ruido.</h1>
      <p class="lead">
        EstimaMus convierte vuestra próxima reunión de estimación en una mesa
        tranquila: cada persona elige su carta del mazo de la sala, las dudas
        salen a la luz y la decisión queda guardada.
      </p>
      <div class="actions">
        <span class="btn btn-primary">
          Entrar y crear una sala
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M5 12h14" /><path d="m12 5 7 7-7 7" />
          </svg>
        </span>
        <span class="btn btn-secondary">Ver cómo funciona</span>
      </div>
      <p class="note">Acceso con Google o GitHub, sin contraseñas ni registros interminables.</p>
    </section>
    <div class="suit-table">
      <div class="fan">${fanHtml}</div>
    </div>
  </main>
</body>
</html>`

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  await page.setContent(html, { waitUntil: 'load' })
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      Array.from(document.images).map((img) =>
        img.complete ? Promise.resolve() : img.decode().catch(() => {}),
      ),
    )
  })
  await page.screenshot({ path: 'public/og-image.png', type: 'png', animations: 'disabled' })
} finally {
  await browser.close()
}

console.log('Generado public/og-image.png (1200x630)')

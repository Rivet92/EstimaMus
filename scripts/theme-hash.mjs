// Imprime el hash CSP del script inline del tema en index.html.
// Uso: node scripts/theme-hash.mjs
// Copia la salida ('sha256-…') a script-src en vercel.json y public/_headers.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const html = readFileSync('index.html', 'utf8')
const match = html.match(/<script data-theme-init>([\s\S]*?)<\/script>/)

if (!match) {
  throw new Error('No se encontró <script data-theme-init> en index.html.')
}

const hash = createHash('sha256').update(match[1] ?? '', 'utf8').digest('base64')
console.log(`'sha256-${hash}'`)

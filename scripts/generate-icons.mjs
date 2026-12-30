// Genera los iconos de la PWA a partir del favicon (moneda de oros).
// Uso: node scripts/generate-icons.mjs
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'

const source = 'public/favicon.png'
const outDir = 'public/icons'
await mkdir(outDir, { recursive: true })

const sizes = [
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
  { file: 'maskable-512.png', size: 512 },
  { file: 'apple-touch-icon.png', size: 180 },
]

for (const { file, size } of sizes) {
  await sharp(source)
    .resize(size, size, { fit: 'contain', background: '#f3e4c4' })
    .png({ compressionLevel: 9, palette: true })
    .toFile(`${outDir}/${file}`)
  console.log(`Generado ${outDir}/${file} (${size}x${size})`)
}

// Moneda de la marca para la cabecera (Brand): se muestra a 20-32px CSS,
// por lo que se parte de un WebP de 512x512 para pantallas de alta densidad.
const coinSize = 512
await sharp(source)
  .resize(coinSize, coinSize, { fit: 'contain', kernel: 'lanczos3' })
  .webp({ quality: 90 })
  .toFile('public/brand-coin.webp')
console.log(`Generado public/brand-coin.webp (${coinSize}x${coinSize})`)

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

// Moneda de la marca para la cabecera (Brand): se muestra a 20-32px CSS, así
// que basta con variantes de 64 y 128 px para pantallas de hasta 4x.
const coinSizes = [
  { file: 'brand-coin-64.webp', size: 64 },
  { file: 'brand-coin-128.webp', size: 128 },
]
for (const { file, size } of coinSizes) {
  await sharp(source)
    .resize(size, size, { fit: 'contain', kernel: 'lanczos3' })
    .webp({ quality: 85, method: 4 })
    .toFile(`public/${file}`)
  console.log(`Generado public/${file} (${size}x${size})`)
}

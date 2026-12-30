// Genera dist/robots.txt y dist/sitemap.xml tras el build.
// Usa VITE_SITE_URL (sin barra final); si no está definida, omite el sitemap
// y avisa, para que el build de desarrollo/CI no falle.
import { loadEnv } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'

const env = { ...loadEnv('production', process.cwd(), 'VITE_'), ...process.env }
const rawSiteUrl = (env.VITE_SITE_URL ?? '').trim().replace(/\/+$/, '')
const siteUrl = /^https?:\/\/[^\s/]+$/i.test(rawSiteUrl) ? rawSiteUrl : ''

const distDir = 'dist'
await mkdir(distDir, { recursive: true })

const publicPages = ['', 'aviso-legal', 'privacidad', 'cookies', 'terminos']

let robots = `User-agent: *
Allow: /
Disallow: /sala/
Disallow: /auth/
Disallow: /login
`
if (siteUrl) {
  robots += `\nSitemap: ${siteUrl}/sitemap.xml\n`

  const urls = publicPages
    .map((page) => `  <url><loc>${siteUrl}/${page}</loc></url>`)
    .join('\n')
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`
  await writeFile(`${distDir}/sitemap.xml`, sitemap)
} else {
  console.warn(
    '[generate-seo] VITE_SITE_URL no definida o no válida: no se genera sitemap.xml ni canonical/OG absolutos.',
  )
}

await writeFile(`${distDir}/robots.txt`, robots)
console.log('[generate-seo] dist/robots.txt generado' + (siteUrl ? ' y dist/sitemap.xml' : ''))

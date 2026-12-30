import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

/**
 * Inyecta canonical, Open Graph absolutos, imagen social y JSON-LD en el HTML
 * cuando `VITE_SITE_URL` es una URL http(s) válida. Sin ella no inyecta nada.
 */
function seoHtmlPlugin(mode: string): Plugin {
  let siteUrl = ''
  return {
    name: 'estimamus-seo-html',
    configResolved() {
      const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env }
      const raw = (env.VITE_SITE_URL ?? '').trim().replace(/\/+$/, '')
      siteUrl = /^https?:\/\/[^\s/]+$/i.test(raw) ? raw : ''
    },
    transformIndexHtml(html) {
      if (!siteUrl) return html
      const url = escapeHtml(`${siteUrl}/`)
      const image = escapeHtml(`${siteUrl}/og-image.png`)
      const jsonLd = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebSite',
            name: 'EstimaMus',
            url: `${siteUrl}/`,
            inLanguage: 'es-ES',
          },
          {
            '@type': 'SoftwareApplication',
            name: 'EstimaMus',
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'Web',
            inLanguage: 'es-ES',
            url: `${siteUrl}/`,
            description:
              'Planning poker en español con baraja española: cuatro mazos, votación en tiempo real y estadísticas al revelar.',
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
          },
        ],
      }).replaceAll('<', '\\u003c')
      const tags = `<link rel="canonical" href="${url}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:image" content="${image}" />
    <script type="application/ld+json">${jsonLd}</script>`
      return html.replace('<!-- seo:site -->', tags)
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    seoHtmlPlugin(mode),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.ico', 'favicon.png', 'theme-init.js', 'og-image.png'],
      manifest: {
        name: 'EstimaMus',
        short_name: 'EstimaMus',
        description:
          'Planning poker en español con baraja española: cuatro mazos, votación en tiempo real y estadísticas al revelar.',
        lang: 'es',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#f3e4c4',
        theme_color: '#f3e4c4',
        handle_links: 'preferred',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: '/icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,webmanifest}'],
        globIgnores: ['cartas/webp/**'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: /\/cartas\/webp\/.*\.webp$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'cartas-webp',
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/components/ui/**',
        'src/lib/database.types.ts',
        'src/vite-env.d.ts',
        'src/main.tsx',
      ],
      thresholds: {
        'src/lib/**/*.{ts,tsx}': {
          lines: 90,
          functions: 90,
          branches: 80,
          statements: 90,
        },
        'src/features/room/{roomRealtimePolicy,voteCache,roomMappers,roomBroadcast,roomPresence,roomSync,statsPresentation,votePresentation,roundHistory,roomTransitions,handDrag}.ts':
          {
            lines: 95,
            functions: 95,
            branches: 90,
            statements: 95,
          },
        'src/features/rooms/myRoomsFilters.ts': {
          lines: 95,
          functions: 95,
          branches: 90,
          statements: 95,
        },
      },
    },
  },
}))

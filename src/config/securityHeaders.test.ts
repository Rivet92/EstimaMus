import { describe, expect, it } from 'vitest'
import indexHtml from '../../index.html?raw'
import headersFile from '../../public/_headers?raw'
import vercelRaw from '../../vercel.json?raw'

interface VercelConfig {
  headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>
}

const vercel = JSON.parse(vercelRaw) as VercelConfig

const COMMON_HEADERS = [
  'X-Content-Type-Options',
  'Referrer-Policy',
  'Permissions-Policy',
  'Strict-Transport-Security',
  'Content-Security-Policy',
]

function getHeadersFileValue(name: string): string | null {
  const line = headersFile
    .split('\n')
    .map((entry) => entry.trim())
    .find((entry) => entry.toLowerCase().startsWith(`${name.toLowerCase()}:`))
  return line ? line.slice(line.indexOf(':') + 1).trim() : null
}

function getVercelValue(name: string): string | null {
  const allHeaders = vercel.headers
    .filter((block) => block.source === '/(.*)')
    .flatMap((block) => block.headers)
  return allHeaders.find((header) => header.key.toLowerCase() === name.toLowerCase())?.value ?? null
}

function getVercelValueForSource(source: string, name: string): string | null {
  const block = vercel.headers.find((entry) => entry.source === source)
  return (
    block?.headers.find((header) => header.key.toLowerCase() === name.toLowerCase())?.value ?? null
  )
}

function getHeadersFileBlockValue(path: string, name: string): string | null {
  let currentPath = ''
  for (const rawLine of headersFile.split('\n')) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    if (!/^\s/.test(rawLine)) {
      currentPath = line
      continue
    }
    if (currentPath !== path) continue
    const colonIndex = line.indexOf(':')
    if (colonIndex === -1) continue
    if (line.slice(0, colonIndex).trim().toLowerCase() === name.toLowerCase()) {
      return line.slice(colonIndex + 1).trim()
    }
  }
  return null
}

describe('cabeceras de seguridad', () => {
  it.each(COMMON_HEADERS)('%s coincide en public/_headers y vercel.json', (name) => {
    const fromFile = getHeadersFileValue(name)
    const fromVercel = getVercelValue(name)
    expect(fromFile).not.toBeNull()
    expect(fromVercel).not.toBeNull()
    expect(fromVercel).toBe(fromFile)
  })

  it('la CSP de producción no incluye orígenes locales de Supabase', () => {
    const csp = getHeadersFileValue('Content-Security-Policy') ?? ''
    const connectSrc = csp.split(';').find((part) => part.trim().startsWith('connect-src')) ?? ''
    expect(connectSrc).not.toMatch(/127\.0\.0\.1|localhost|ws:\/\//)
  })

  it('la CSP mantiene las directivas mínimas de seguridad', () => {
    const csp = getHeadersFileValue('Content-Security-Policy') ?? ''
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).toContain("object-src 'none'")
    expect(csp).toContain("base-uri 'self'")
    expect(csp).toContain("script-src 'self'")
  })

  it('permite el script inline del tema mediante su hash y no lo carga como archivo externo', async () => {
    const match = indexHtml.match(/<script data-theme-init>([\s\S]*?)<\/script>/)
    expect(match?.[1]).toBeTruthy()
    const digest = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(match?.[1] ?? ''),
    )
    const hash = btoa(String.fromCharCode(...new Uint8Array(digest)))
    const expectedHash = `'sha256-${hash}'`

    expect(getHeadersFileValue('Content-Security-Policy')).toContain(expectedHash)
    expect(getVercelValue('Content-Security-Policy')).toContain(expectedHash)
    expect(indexHtml).not.toContain('/theme-init.js')
  })

  it('mantiene sincronizadas las cabeceras de caché de assets y cartas', () => {
    const cases = [
      ['/assets/(.*)', '/assets/*'],
      ['/cartas/webp/(.*)', '/cartas/webp/*'],
    ] as const

    for (const [vercelSource, headersPath] of cases) {
      const vercelValue = getVercelValueForSource(vercelSource, 'Cache-Control')
      expect(vercelValue).not.toBeNull()
      expect(getHeadersFileBlockValue(headersPath, 'Cache-Control')).toBe(vercelValue)
    }

    expect(getVercelValueForSource('/cartas/webp/(.*)', 'Cache-Control')).toBe(
      'public, max-age=31536000, immutable',
    )
  })
})

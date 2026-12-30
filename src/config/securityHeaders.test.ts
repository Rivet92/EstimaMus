import { describe, expect, it } from 'vitest'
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
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildExportFilename, downloadJsonFile } from './download'

interface FakeLink {
  href: string
  download: string
  rel: string
  style: Record<string, string>
  click: ReturnType<typeof vi.fn>
  remove: ReturnType<typeof vi.fn>
}

function stubDownloadEnvironment() {
  const link: FakeLink = {
    href: '',
    download: '',
    rel: '',
    style: {},
    click: vi.fn(),
    remove: vi.fn(),
  }
  const appendChild = vi.fn()
  const createElement = vi.fn(() => link)

  vi.stubGlobal('document', {
    createElement,
    body: { appendChild },
  })
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test-url')
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)

  return { link, appendChild, createElement }
}

describe('buildExportFilename', () => {
  it('incluye la fecha local con ceros a la izquierda', () => {
    expect(buildExportFilename(new Date(2026, 0, 5))).toBe('estimamus-mis-datos-2026-01-05.json')
    expect(buildExportFilename(new Date(2026, 11, 29))).toBe('estimamus-mis-datos-2026-12-29.json')
  })
})

describe('downloadJsonFile', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('crea el enlace, pulsa y limpia el objeto URL', () => {
    const { link, appendChild, createElement } = stubDownloadEnvironment()
    const createObjectURL = vi.mocked(URL.createObjectURL)
    const revokeObjectURL = vi.mocked(URL.revokeObjectURL)

    downloadJsonFile({ hola: 'mundo' }, 'datos.json')

    expect(createElement).toHaveBeenCalledWith('a')
    expect(appendChild).toHaveBeenCalledWith(link)
    expect(link.href).toBe('blob:test-url')
    expect(link.download).toBe('datos.json')
    expect(link.click).toHaveBeenCalledTimes(1)
    expect(link.remove).toHaveBeenCalledTimes(1)

    const blob = createObjectURL.mock.calls[0]?.[0]
    expect(blob).toBeInstanceOf(Blob)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test-url')
  })
})

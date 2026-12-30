import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AUTH_DESTINATION_KEY,
  consumeAuthDestination,
  peekAuthDestination,
  rememberAuthDestination,
  sanitizeNextPath,
} from './authRedirect'

function createMemoryStorage(): Storage {
  const entries = new Map<string, string>()
  return {
    get length() {
      return entries.size
    },
    clear: () => {
      entries.clear()
    },
    getItem: (key) => entries.get(key) ?? null,
    key: (index) => Array.from(entries.keys())[index] ?? null,
    removeItem: (key) => {
      entries.delete(key)
    },
    setItem: (key, value) => {
      entries.set(key, value)
    },
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('sanitizeNextPath', () => {
  it('acepta rutas internas seguras', () => {
    expect(sanitizeNextPath('/')).toBe('/')
    expect(sanitizeNextPath('/sala/ABCD2345')).toBe('/sala/ABCD2345')
    expect(sanitizeNextPath('/login?next=/sala/X')).toBe('/login?next=/sala/X')
    expect(sanitizeNextPath('/sala/ABCD2345?next=%2Fotra#mesa')).toBe(
      '/sala/ABCD2345?next=%2Fotra#mesa',
    )
  })

  it('rechaza destinos externos, protocol-relative y caracteres peligrosos', () => {
    expect(sanitizeNextPath('https://evil.example/sala')).toBe('/')
    expect(sanitizeNextPath('http://evil.example')).toBe('/')
    expect(sanitizeNextPath('//evil.example')).toBe('/')
    expect(sanitizeNextPath('/\\evil.example')).toBe('/')
    expect(sanitizeNextPath('/sala\n/evil')).toBe('/')
    expect(sanitizeNextPath('/sala\t/evil')).toBe('/')
    expect(sanitizeNextPath('/sala\u0000')).toBe('/')
    expect(sanitizeNextPath('sala/ABCD2345')).toBe('/')
    expect(sanitizeNextPath('javascript:alert(1)')).toBe('/')
    expect(sanitizeNextPath('')).toBe('/')
    expect(sanitizeNextPath(null)).toBe('/')
    expect(sanitizeNextPath(undefined)).toBe('/')
    expect(sanitizeNextPath('//evil.example', '/login')).toBe('/login')
  })
})

describe('destino recordado en sessionStorage', () => {
  it('recuerda, espía sin borrar y consume una sola vez', () => {
    const storage = createMemoryStorage()
    vi.stubGlobal('sessionStorage', storage)

    rememberAuthDestination('/sala/ABCD2345?next=1')
    expect(storage.getItem(AUTH_DESTINATION_KEY)).toBe('/sala/ABCD2345?next=1')
    expect(peekAuthDestination()).toBe('/sala/ABCD2345?next=1')
    expect(storage.getItem(AUTH_DESTINATION_KEY)).toBe('/sala/ABCD2345?next=1')
    expect(consumeAuthDestination()).toBe('/sala/ABCD2345?next=1')
    expect(storage.getItem(AUTH_DESTINATION_KEY)).toBeNull()
    expect(peekAuthDestination()).toBe('/')
    expect(consumeAuthDestination()).toBe('/')
  })

  it('sanea al guardar y al leer valores manipulados', () => {
    const storage = createMemoryStorage()
    vi.stubGlobal('sessionStorage', storage)

    rememberAuthDestination('https://evil.example')
    expect(peekAuthDestination()).toBe('/')

    storage.setItem(AUTH_DESTINATION_KEY, '//evil.example')
    expect(peekAuthDestination()).toBe('/')
    expect(consumeAuthDestination()).toBe('/')
    expect(storage.getItem(AUTH_DESTINATION_KEY)).toBeNull()
  })

  it('tolera que sessionStorage no exista o falle', () => {
    vi.stubGlobal('sessionStorage', undefined)
    expect(() => rememberAuthDestination('/sala/ABCD2345')).not.toThrow()
    expect(peekAuthDestination()).toBe('/')
    expect(consumeAuthDestination()).toBe('/')

    const failingStorage = {
      getItem: () => {
        throw new Error('sin acceso')
      },
      setItem: () => {
        throw new Error('sin acceso')
      },
      removeItem: () => {
        throw new Error('sin acceso')
      },
    }
    vi.stubGlobal('sessionStorage', failingStorage)
    expect(() => rememberAuthDestination('/sala/ABCD2345')).not.toThrow()
    expect(peekAuthDestination()).toBe('/')
    expect(consumeAuthDestination()).toBe('/')
  })
})

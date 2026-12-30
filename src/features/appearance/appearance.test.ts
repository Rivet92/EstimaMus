import { beforeEach, describe, expect, it } from 'vitest'
import {
  CARD_STYLE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  parseCardStyle,
  parseThemePreference,
  readCardStyle,
  readStoredValue,
  readThemePreference,
  resolveTheme,
  writeStoredValue,
} from './appearance'

function createMemoryStorage(): Storage {
  const values = new Map<string, string>()
  return {
    get length() {
      return values.size
    },
    clear: () => {
      values.clear()
    },
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => {
      values.delete(key)
    },
    setItem: (key, value) => {
      values.set(key, value)
    },
  }
}

describe('appearance', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: createMemoryStorage(),
      configurable: true,
    })
  })

  it('resuelve el tema activo según la preferencia y el sistema', () => {
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
  })

  it('valida y normaliza las preferencias', () => {
    expect(parseThemePreference('dark')).toBe('dark')
    expect(parseThemePreference('system')).toBe('system')
    expect(parseThemePreference('auto')).toBe('light')
    expect(parseThemePreference(null)).toBe('light')

    expect(parseCardStyle('simple')).toBe('simple')
    expect(parseCardStyle('illustrated')).toBe('illustrated')
    expect(parseCardStyle('otro')).toBe('illustrated')
    expect(parseCardStyle(undefined)).toBe('illustrated')
  })

  it('lee y escribe preferencias en almacenamiento', () => {
    expect(readThemePreference()).toBe('light')
    expect(readCardStyle()).toBe('illustrated')

    writeStoredValue(THEME_STORAGE_KEY, 'dark')
    writeStoredValue(CARD_STYLE_STORAGE_KEY, 'simple')

    expect(readStoredValue(THEME_STORAGE_KEY)).toBe('dark')
    expect(readThemePreference()).toBe('dark')
    expect(readCardStyle()).toBe('simple')
  })

  it('tolera un localStorage bloqueado', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      get() {
        throw new Error('bloqueado')
      },
      configurable: true,
    })

    expect(readStoredValue(THEME_STORAGE_KEY)).toBeNull()
    expect(() => writeStoredValue(THEME_STORAGE_KEY, 'dark')).not.toThrow()
    expect(readThemePreference()).toBe('light')
  })
})

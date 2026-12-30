import { describe, expect, it } from 'vitest'
import { formatDateEs, formatDateTimeEs, formatDecimalEs1, getInitials } from './format'

describe('formatDateEs', () => {
  it('formatea una fecha válida en español sin hora', () => {
    const result = formatDateEs('2026-01-15T12:30:00')
    expect(result).toContain('15')
    expect(result).toContain('2026')
    expect(result).not.toContain('12:30')
  })

  it('devuelve cadena vacía para fechas inválidas o vacías', () => {
    expect(formatDateEs('')).toBe('')
    expect(formatDateEs('no-es-una-fecha')).toBe('')
  })
})

describe('formatDateTimeEs', () => {
  it('formatea una fecha válida en español', () => {
    const result = formatDateTimeEs('2026-01-15T12:30:00')
    expect(result).toContain('15')
    expect(result).toContain('2026')
    expect(result).toContain('12:30')
  })

  it('devuelve cadena vacía para fechas inválidas o vacías', () => {
    expect(formatDateTimeEs('')).toBe('')
    expect(formatDateTimeEs('no-es-una-fecha')).toBe('')
  })
})

describe('getInitials', () => {
  it('toma la inicial de las dos primeras palabras en mayúsculas', () => {
    expect(getInitials('Ana Pérez')).toBe('AP')
    expect(getInitials('  bruno   garcía  ')).toBe('BG')
    expect(getInitials('élida')).toBe('É')
    expect(getInitials('María José López')).toBe('MJ')
  })

  it('devuelve J si no hay nombre', () => {
    expect(getInitials('')).toBe('J')
    expect(getInitials('   ')).toBe('J')
  })
})

describe('formatDecimalEs1', () => {
  it('formatea con un decimal en español', () => {
    expect(formatDecimalEs1(1.5)).toBe('1,5')
    expect(formatDecimalEs1(13)).toBe('13,0')
    expect(formatDecimalEs1(5)).toBe('5,0')
    expect(formatDecimalEs1(5.25)).toBe('5,3')
    expect(formatDecimalEs1(2.5)).toBe('2,5')
  })
})

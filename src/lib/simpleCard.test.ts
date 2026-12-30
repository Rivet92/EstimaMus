import { describe, expect, it } from 'vitest'
import { getSimpleCardContent } from './simpleCard'

describe('getSimpleCardContent', () => {
  it('muestra etiquetas grandes para valores numéricos y tallas', () => {
    expect(getSimpleCardContent('fibonacci', '5')).toEqual({
      kind: 'label',
      label: '5',
      size: 'short',
    })
    expect(getSimpleCardContent('fibonacci', '233')).toEqual({
      kind: 'label',
      label: '233',
      size: 'medium',
    })
    expect(getSimpleCardContent('powers_of_two', '256')).toEqual({
      kind: 'label',
      label: '256',
      size: 'medium',
    })
    expect(getSimpleCardContent('tshirt', 'xs')).toEqual({
      kind: 'label',
      label: 'XS',
      size: 'short',
    })
    expect(getSimpleCardContent('tshirt', 'xxxl')).toEqual({
      kind: 'label',
      label: 'XXXL',
      size: 'long',
    })
  })

  it('usa iconos para los valores especiales', () => {
    expect(getSimpleCardContent('fibonacci', '?')).toEqual({ kind: 'icon', icon: 'help' })
    expect(getSimpleCardContent('tshirt', 'coffee')).toEqual({
      kind: 'icon',
      icon: 'coffee',
    })
  })

  it('conserva un fallback textual para valores desconocidos', () => {
    expect(getSimpleCardContent('fibonacci', 'zzz')).toEqual({
      kind: 'label',
      label: 'zzz',
      size: 'medium',
    })
  })
})

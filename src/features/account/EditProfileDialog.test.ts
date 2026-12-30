import { describe, expect, it } from 'vitest'
import { editProfileSchema } from './profileValidation'

describe('editProfileSchema', () => {
  it('acepta un nombre válido y lo recorta', () => {
    const result = editProfileSchema.safeParse({ displayName: '  Ana Pérez  ' })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.displayName).toBe('Ana Pérez')
    }
  })

  it('rechaza un nombre vacío o solo con espacios', () => {
    expect(editProfileSchema.safeParse({ displayName: '' }).success).toBe(false)
    expect(editProfileSchema.safeParse({ displayName: '    ' }).success).toBe(false)
  })

  it('rechaza un nombre de más de 80 caracteres', () => {
    expect(editProfileSchema.safeParse({ displayName: 'a'.repeat(80) }).success).toBe(true)
    expect(editProfileSchema.safeParse({ displayName: 'a'.repeat(81) }).success).toBe(false)
  })

  it('rechaza caracteres de control', () => {
    expect(editProfileSchema.safeParse({ displayName: 'Ana\tPérez' }).success).toBe(false)
    expect(editProfileSchema.safeParse({ displayName: 'Ana\nPérez' }).success).toBe(false)
  })
})

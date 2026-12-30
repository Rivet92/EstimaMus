import { describe, expect, it } from 'vitest'
import { normalizeRole } from './types'

describe('normalizeRole', () => {
  it('reconoce host exactamente', () => {
    expect(normalizeRole('host')).toBe('host')
  })

  it('trata cualquier otro valor como member', () => {
    expect(normalizeRole('member')).toBe('member')
    expect(normalizeRole('admin')).toBe('member')
    expect(normalizeRole('')).toBe('member')
  })
})

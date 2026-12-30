import { describe, expect, it } from 'vitest'
import { getTermsGateState, type TermsGateStateParams } from './termsGateState'

const BASE_STATE: TermsGateStateParams = {
  hasUser: true,
  isProfilePending: false,
  isProfileError: false,
  profileExists: true,
  profileTermsVersion: '2026-12-29',
  currentTermsVersion: '2026-12-29',
}

describe('getTermsGateState', () => {
  it('muestra el contenido si no hay sesión', () => {
    expect(getTermsGateState({ ...BASE_STATE, hasUser: false, profileExists: false })).toBe('render')
  })

  it('carga mientras se obtiene el perfil', () => {
    expect(getTermsGateState({ ...BASE_STATE, isProfilePending: true })).toBe('loading')
  })

  it('muestra el contenido si la versión aceptada coincide con la vigente', () => {
    expect(getTermsGateState(BASE_STATE)).toBe('render')
  })

  it('pide aceptación si la versión es nula o distinta', () => {
    expect(getTermsGateState({ ...BASE_STATE, profileTermsVersion: null })).toBe('accept')
    expect(getTermsGateState({ ...BASE_STATE, profileTermsVersion: '2025-01-01' })).toBe('accept')
  })

  it('muestra error con reintento si falla la carga o no hay perfil', () => {
    expect(getTermsGateState({ ...BASE_STATE, isProfileError: true })).toBe('error')
    expect(getTermsGateState({ ...BASE_STATE, profileExists: false })).toBe('error')
  })
})

import { describe, expect, it, vi } from 'vitest'
import { performAccountDeletion } from './accountActions'

function createDeps() {
  return {
    deleteAccount: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
    clearCache: vi.fn(),
    signOutLocal: vi.fn<() => Promise<unknown>>().mockResolvedValue(undefined),
    navigateHome: vi.fn(),
  }
}

describe('performAccountDeletion', () => {
  it('borra la cuenta, limpia la caché, cierra sesión local y vuelve a la portada', async () => {
    const deps = createDeps()
    const order: string[] = []

    deps.deleteAccount.mockImplementation(async () => {
      order.push('delete')
    })
    deps.clearCache.mockImplementation(() => {
      order.push('clear')
    })
    deps.signOutLocal.mockImplementation(async () => {
      order.push('signout')
    })
    deps.navigateHome.mockImplementation(() => {
      order.push('navigate')
    })

    await performAccountDeletion(deps)

    expect(order).toEqual(['delete', 'clear', 'signout', 'navigate'])
  })

  it('si falla el borrado no limpia la sesión ni navega', async () => {
    const deps = createDeps()
    deps.deleteAccount.mockRejectedValue(new Error('boom'))

    await expect(performAccountDeletion(deps)).rejects.toThrow('boom')

    expect(deps.clearCache).not.toHaveBeenCalled()
    expect(deps.signOutLocal).not.toHaveBeenCalled()
    expect(deps.navigateHome).not.toHaveBeenCalled()
  })

  it('aunque falle el cierre de sesión local, navega a la portada', async () => {
    const deps = createDeps()
    deps.signOutLocal.mockRejectedValue(new Error('sin sesión'))

    await expect(performAccountDeletion(deps)).resolves.toBeUndefined()

    expect(deps.clearCache).toHaveBeenCalledTimes(1)
    expect(deps.navigateHome).toHaveBeenCalledTimes(1)
  })
})

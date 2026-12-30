import { describe, expect, it } from 'vitest'
import { extractOnlineUserIds } from './roomPresence'

describe('extractOnlineUserIds', () => {
  it('devuelve lista vacía con estado vacío', () => {
    expect(extractOnlineUserIds({})).toEqual([])
  })

  it('extrae y deduplica usuarios con varias conexiones', () => {
    const state = {
      key1: [{ user_id: 'user-1' }, { user_id: 'user-1' }],
      key2: [{ user_id: 'user-2' }],
    }
    expect(extractOnlineUserIds(state).sort()).toEqual(['user-1', 'user-2'])
  })

  it('ignora presencias sin user_id válido o con tipos incorrectos', () => {
    const state = {
      key1: [null, { user_id: '' }, { user_id: 123 }, {}, 'texto'],
      key2: [{ user_id: 'user-3' }],
    }
    expect(extractOnlineUserIds(state)).toEqual(['user-3'])
  })
})

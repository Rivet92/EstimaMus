import { describe, expect, it } from 'vitest'
import {
  formatHistoryVoteLabel,
  getHistoryVoterName,
  groupVotesByRound,
  mapItemRoundVoteRows,
} from './roundHistory'

describe('mapItemRoundVoteRows', () => {
  it('normaliza las filas de la RPC y tolera user_id no string', () => {
    const rows = mapItemRoundVoteRows([
      { round: 1, vote_id: 'v1', user_id: 'u1', value: '5' },
      { round: 2, vote_id: 'v2', user_id: null, value: '?' },
      {
        round: 2,
        vote_id: 'v3',
        user_id: 42 as unknown as string,
        value: '8',
      },
    ])

    expect(rows).toEqual([
      { round: 1, voteId: 'v1', userId: 'u1', value: '5' },
      { round: 2, voteId: 'v2', userId: null, value: '?' },
      { round: 2, voteId: 'v3', userId: null, value: '8' },
    ])
  })
})

describe('groupVotesByRound', () => {
  it('agrupa por ronda, ordena ascendente y conserva el orden interno', () => {
    const groups = groupVotesByRound([
      { round: 2, voteId: 'v3', userId: 'u1', value: '8' },
      { round: 1, voteId: 'v1', userId: 'u1', value: '5' },
      { round: 1, voteId: 'v2', userId: 'u2', value: '13' },
    ])

    expect(groups).toEqual([
      {
        round: 1,
        votes: [
          { voteId: 'v1', userId: 'u1', value: '5' },
          { voteId: 'v2', userId: 'u2', value: '13' },
        ],
      },
      { round: 2, votes: [{ voteId: 'v3', userId: 'u1', value: '8' }] },
    ])
  })

  it('devuelve una lista vacía sin votos', () => {
    expect(groupVotesByRound([])).toEqual([])
  })
})

describe('getHistoryVoterName', () => {
  const names = new Map([['u1', 'Ana']])

  it('usa el nombre del miembro, Miembro si no está y Cuenta eliminada si no hay usuario', () => {
    expect(getHistoryVoterName('u1', names)).toBe('Ana')
    expect(getHistoryVoterName('u2', names)).toBe('Miembro')
    expect(getHistoryVoterName(null, names)).toBe('Cuenta eliminada')
  })
})

describe('formatHistoryVoteLabel', () => {
  it('traduce valores del mazo y especiales', () => {
    expect(formatHistoryVoteLabel('fibonacci', '8')).toBe('8')
    expect(formatHistoryVoteLabel('fibonacci', '?')).toBe('No lo sé')
    expect(formatHistoryVoteLabel('tshirt', 'xl')).toBe('XL')
  })
})

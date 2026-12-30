import { describe, expect, it } from 'vitest'
import type { DeckVoteValue } from '@/lib/decks'
import type { RoundVote } from './types'
import { applyConfirmedVote, applyOptimisticVote } from './voteCache'

const OTHER: RoundVote = { voteId: 'v-other', userId: 'user-2', value: '8' }
const OWN: RoundVote = { voteId: 'v-own', userId: 'user-1', value: '3' }

describe('applyOptimisticVote', () => {
  it('añade el voto propio a una lista vacía', () => {
    expect(applyOptimisticVote([], 'user-1', '5')).toEqual([
      { voteId: 'optimistic-user-1', userId: 'user-1', value: '5' },
    ])
  })

  it('sustituye solo el voto propio conservando su id y posición', () => {
    const rows = [OTHER, OWN]
    const result = applyOptimisticVote(rows, 'user-1', '13')

    expect(result).toEqual([OTHER, { voteId: 'v-own', userId: 'user-1', value: '13' }])
    expect(rows).toEqual([OTHER, OWN])
  })

  it('no muta el array original al añadir', () => {
    const rows = [OTHER]
    const result = applyOptimisticVote(rows, 'user-1', '5')

    expect(result).toHaveLength(2)
    expect(rows).toEqual([OTHER])
    expect(result[0]).toBe(OTHER)
  })
})

describe('applyConfirmedVote', () => {
  it('sustituye el voto optimista por el confirmado', () => {
    const rows = [OTHER, { voteId: 'optimistic-user-1', userId: 'user-1', value: '5' as DeckVoteValue }]
    const result = applyConfirmedVote(rows, { voteId: 'v-real', userId: 'user-1', value: '5' })

    expect(result).toEqual([
      OTHER,
      { voteId: 'v-real', userId: 'user-1', value: '5' },
    ])
  })

  it('añade el voto confirmado si la lista no lo tenía', () => {
    const result = applyConfirmedVote([OTHER], { voteId: 'v-real', userId: 'user-1', value: '2' })

    expect(result).toEqual([OTHER, { voteId: 'v-real', userId: 'user-1', value: '2' }])
  })

  it('no muta el array original', () => {
    const rows = [OTHER]
    applyConfirmedVote(rows, { voteId: 'v-real', userId: 'user-1', value: '2' })

    expect(rows).toEqual([OTHER])
  })
})

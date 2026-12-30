import { describe, expect, it } from 'vitest'
import type { RoundVote } from './types'
import {
  getAnonymousVotes,
  getRevealedVotesByUserId,
  getVotedUserIds,
} from './votePresentation'

const VOTES: RoundVote[] = [
  { voteId: 'vote-1', userId: 'user-a', value: '5' },
  { voteId: 'vote-2', userId: 'user-b', value: '8' },
  { voteId: 'vote-3', userId: null, value: '13' },
  { voteId: 'vote-4', userId: null, value: '?' },
]

describe('votePresentation', () => {
  it('obtiene los ids de usuarios con voto sin incluir anónimos', () => {
    expect([...getVotedUserIds(VOTES)]).toEqual(['user-a', 'user-b'])
  })

  it('indexa los votos revelados con identidad y omite anónimos y valores nulos', () => {
    const byUser = getRevealedVotesByUserId([
      ...VOTES,
      { voteId: 'vote-5', userId: 'user-c', value: null },
    ])

    expect([...byUser.entries()]).toEqual([
      ['user-a', '5'],
      ['user-b', '8'],
    ])
  })

  it('separa los votos anónimos conservando cada voto individual', () => {
    const anonymous = getAnonymousVotes(VOTES)

    expect(anonymous.map((vote) => vote.voteId)).toEqual(['vote-3', 'vote-4'])
  })
})

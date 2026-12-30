import { useMemo } from 'react'
import type { Suit } from '@/lib/cards'
import type { DeckId } from '@/lib/decks'
import type { ItemStatus } from '@/lib/types'
import { cn } from '@/lib/utils'
import { useRoomStore } from '../../roomStore'
import {
  getAnonymousVotes,
  getRevealedVotesByUserId,
  getVotedUserIds,
} from '../../votePresentation'
import type { RoomMember, RoundVote, VotesStatus } from '../../types'
import { AnonymousVoteTile, MemberVoteCard, type MemberVoteCardState } from '../MemberVoteCard'

interface MemberVoteGridProps {
  members: RoomMember[]
  votes: RoundVote[]
  votesStatus: VotesStatus
  itemStatus: ItemStatus
  currentUserId: string
  deck: DeckId
  suit: Suit
  onRequestRemove?: (member: RoomMember) => void
}

export function MemberVoteGrid({
  members,
  votes,
  votesStatus,
  itemStatus,
  currentUserId,
  deck,
  suit,
  onRequestRemove,
}: MemberVoteGridProps) {
  const onlineUserIds = useRoomStore((state) => state.onlineUserIds)
  const onlineUserSet = useMemo(() => new Set(onlineUserIds), [onlineUserIds])

  const states = useMemo<MemberVoteCardState[]>(() => {
    if (votesStatus === 'loading') {
      return members.map((): MemberVoteCardState => ({ phase: 'loading' }))
    }
    if (votesStatus === 'error') {
      return members.map((): MemberVoteCardState => ({ phase: 'unavailable' }))
    }
    if (itemStatus === 'voting') {
      const votedUserIds = getVotedUserIds(votes)
      return members.map(
        (member): MemberVoteCardState => ({
          phase: 'voting',
          hasVoted: votedUserIds.has(member.userId),
        }),
      )
    }
    const voteByUserId = getRevealedVotesByUserId(votes)
    return members.map(
      (member): MemberVoteCardState => ({
        phase: 'revealed',
        vote: voteByUserId.get(member.userId) ?? null,
      }),
    )
  }, [members, votes, votesStatus, itemStatus])

  const anonymousVotes = useMemo(() => getAnonymousVotes(votes), [votes])

  return (
    <ul
      className={cn(
        'grid w-full',
        itemStatus === 'voting'
          ? 'grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-2'
          : 'grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-x-3 gap-y-4',
      )}
    >
      {members.map((member, index) => (
        <MemberVoteCard
          key={member.userId}
          member={member}
          isCurrentUser={member.userId === currentUserId}
          isOnline={onlineUserSet.has(member.userId)}
          deck={deck}
          suit={suit}
          state={states[index] ?? { phase: 'unavailable' }}
          onRemove={
            onRequestRemove && member.userId !== currentUserId
              ? () => onRequestRemove(member)
              : undefined
          }
        />
      ))}
      {itemStatus !== 'voting' && votesStatus === 'ready'
        ? anonymousVotes.map((vote) => (
            <AnonymousVoteTile key={vote.voteId} deck={deck} suit={suit} vote={vote.value} />
          ))
        : null}
    </ul>
  )
}

import type { Suit } from '@/lib/cards'
import type { DeckId } from '@/lib/decks'
import type { Item } from '@/lib/types'
import type { RoomMember, RoundVote, VotesStatus } from '../../types'
import { VoteSubmitControl } from '../VoteSubmitControl'
import { MemberVoteGrid } from './MemberVoteGrid'
import { RevealedSide } from './RevealedSide'
import { VotesStatusBanner } from './VotesStatusBanner'
import { VotingArea } from './VotingArea'

interface ActiveTableProps {
  roomId: string
  item: Item
  deck: DeckId
  suit: Suit
  members: RoomMember[]
  votes: RoundVote[]
  votesStatus: VotesStatus
  retryVotes: () => void
  isHost: boolean
  currentUserId: string
  onRequestRemove?: (member: RoomMember) => void
}

export function ActiveTable({
  roomId,
  item,
  deck,
  suit,
  members,
  votes,
  votesStatus,
  retryVotes,
  isHost,
  currentUserId,
  onRequestRemove,
}: ActiveTableProps) {
  const isRevealed = item.status === 'revealed'

  return (
    <div className="flex w-full flex-col gap-5">
      <header className="flex w-full flex-col gap-2.5">
        <h2 className="w-full max-w-none font-display text-2xl font-semibold break-words text-ink [text-wrap:wrap] sm:text-3xl">
          {item.title}
        </h2>

        {item.description ? (
          <p className="w-full text-sm whitespace-pre-line break-words text-ink-soft">
            {item.description}
          </p>
        ) : null}
      </header>

      {item.status === 'voting' ? (
        <div className="flex flex-wrap items-start gap-2">
          <VoteSubmitControl
            roomId={roomId}
            activeItem={item}
            deck={deck}
            votes={votes}
            votesStatus={votesStatus}
            retryVotes={retryVotes}
            currentUserId={currentUserId}
          />
          <VotingArea
            roomId={roomId}
            itemId={item.id}
            isHost={isHost}
            votes={votes}
            votesStatus={votesStatus}
          />
        </div>
      ) : null}

      <section aria-label="Miembros y votos" className="flex w-full min-w-0 flex-col gap-3">
        {item.status !== 'voting' ? (
          <VotesStatusBanner votesStatus={votesStatus} retryVotes={retryVotes} />
        ) : null}

        <MemberVoteGrid
          members={members}
          votes={votes}
          votesStatus={votesStatus}
          itemStatus={item.status}
          currentUserId={currentUserId}
          deck={deck}
          suit={suit}
          onRequestRemove={onRequestRemove}
        />
      </section>

      {isRevealed && votesStatus === 'ready' ? (
        <div className="flex w-full min-w-0 flex-col gap-3">
          <RevealedSide
            roomId={roomId}
            itemId={item.id}
            round={item.round}
            deck={deck}
            suit={suit}
            votes={votes}
            isHost={isHost}
          />
        </div>
      ) : null}
    </div>
  )
}

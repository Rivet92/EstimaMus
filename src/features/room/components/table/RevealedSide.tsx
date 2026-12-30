import { useMemo } from 'react'
import type { Suit } from '@/lib/cards'
import type { DeckId } from '@/lib/decks'
import { computeDeckStats } from '@/lib/scoring'
import { RevealedControls } from '../RevealedControls'
import { VoteStatsPanel } from '../VoteStatsPanel'
import type { RoundVote } from '../../types'

interface RevealedSideProps {
  roomId: string
  itemId: string
  round: number
  deck: DeckId
  suit: Suit
  votes: RoundVote[]
  isHost: boolean
}

export function RevealedSide({
  roomId,
  itemId,
  round,
  deck,
  suit,
  votes,
  isHost,
}: RevealedSideProps) {
  const stats = useMemo(() => {
    const voteValues = votes.flatMap((vote) => (vote.value === null ? [] : [vote.value]))
    return computeDeckStats(deck, voteValues)
  }, [deck, votes])

  return (
    <>
      <VoteStatsPanel stats={stats} deck={deck} suit={suit} />
      {isHost ? (
        <RevealedControls
          key={`${itemId}:${round}`}
          roomId={roomId}
          itemId={itemId}
          deck={deck}
          suggestion={stats.suggestion}
        />
      ) : (
        <p className="rounded-xl bg-card px-3 py-2 text-sm text-ink-soft ring-1 ring-gold-dark/20">
          Esperando a que el anfitrión cierre la ronda.
        </p>
      )}
    </>
  )
}

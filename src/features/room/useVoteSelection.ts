import { isDeckVoteValue, type DeckId, type DeckVoteValue } from '@/lib/decks'
import type { Item } from '@/lib/types'
import { useRoomStore } from './roomStore'
import type { RoundVote, VotesStatus } from './types'

interface VoteSelectionOptions {
  activeItem: Item
  deck: DeckId
  votes: RoundVote[]
  votesStatus: VotesStatus
  currentUserId: string
}

/** Estado compartido de la carta seleccionada entre la mano y el botón de voto. */
export function useVoteSelection({
  activeItem,
  deck,
  votes,
  votesStatus,
  currentUserId,
}: VoteSelectionOptions) {
  const itemId = activeItem.id
  const round = activeItem.round
  const isVoting = activeItem.status === 'voting'
  const isRevealed = activeItem.status === 'revealed'

  const voteDraft = useRoomStore((state) => state.voteDraft)
  const setVoteDraft = useRoomStore((state) => state.setVoteDraft)

  const draftVigente =
    voteDraft !== null && voteDraft.itemId === itemId && voteDraft.round === round
      ? voteDraft
      : null

  const ownVoteRaw = votes.find((vote) => vote.userId === currentUserId)?.value ?? null
  const ownVote =
    ownVoteRaw !== null && isDeckVoteValue(deck, ownVoteRaw) ? ownVoteRaw : null
  const serverOwnVote = votesStatus === 'ready' ? ownVote : null

  const selectedValue: DeckVoteValue | null =
    votesStatus !== 'ready'
      ? null
      : isRevealed
        ? serverOwnVote
        : (draftVigente?.value ?? serverOwnVote ?? null)

  const hasOwnVote = serverOwnVote !== null
  const cardsDisabled = !isVoting || votesStatus !== 'ready'
  const canSubmit =
    isVoting &&
    votesStatus === 'ready' &&
    selectedValue !== null &&
    selectedValue !== serverOwnVote

  return {
    itemId,
    round,
    isVoting,
    selectedValue,
    hasOwnVote,
    cardsDisabled,
    canSubmit,
    setVoteDraft,
  }
}

import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import type { Suit } from '@/lib/cards'
import type { DeckId } from '@/lib/decks'
import { translateRpcError } from '@/lib/rpcErrors'
import type { Item, Room } from '@/lib/types'
import { cn } from '@/lib/utils'
import { useRemoveMember } from '../mutations'
import type { RoomSyncState } from '../roomSync'
import type { RoomMember, RoundVote, VotesStatus } from '../types'
import { ActiveTable } from './table/ActiveTable'
import {
  EmptyRoomState,
  NoPendingState,
  ReadyState,
  SyncingState,
} from './table/EmptyStates'

export interface RoomTableProps {
  room: Room
  deck: DeckId
  items: Item[]
  members: RoomMember[]
  sync: RoomSyncState
  isHost: boolean
  currentUserId: string
  suit: Suit
  votes: RoundVote[]
  votesStatus: VotesStatus
  retryVotes: () => void
}

/** Mesa de la sala: estados base `syncing`/`idle` y mesa activa de votación/revelado. */
export function RoomTable({
  room,
  deck,
  items,
  members,
  sync,
  isHost,
  currentUserId,
  suit,
  votes,
  votesStatus,
  retryVotes,
}: RoomTableProps) {
  const pendingCount = items.filter((item) => item.status === 'pending').length
  const [memberToRemove, setMemberToRemove] = useState<RoomMember | null>(null)
  const removeMember = useRemoveMember(room.id)

  async function handleRemoveMember() {
    if (!memberToRemove || removeMember.isPending) return
    try {
      await removeMember.mutateAsync({ userId: memberToRemove.userId })
      toast.success(`Se ha expulsado a ${memberToRemove.displayName} de la sala.`)
      setMemberToRemove(null)
    } catch (error) {
      toast.error(translateRpcError(error))
    }
  }

  return (
    <>
      <section
        aria-label="Mesa de estimación"
        className={cn(
          'flex min-h-[18rem] w-full flex-1 flex-col gap-4',
          sync.kind === 'active' ? 'justify-start' : 'justify-center',
        )}
      >
        {sync.kind === 'syncing' ? <SyncingState /> : null}

        {sync.kind === 'idle' ? (
          items.length === 0 ? (
            <EmptyRoomState />
          ) : pendingCount > 0 ? (
            <ReadyState pendingCount={pendingCount} isHost={isHost} />
          ) : (
            <NoPendingState />
          )
        ) : null}

        {sync.kind === 'active' ? (
          <ActiveTable
            key={`${sync.item.id}:${sync.item.round}:${sync.votesRound}`}
            roomId={room.id}
            item={sync.item}
            deck={deck}
            suit={suit}
            members={members}
            votes={votes}
            votesStatus={votesStatus}
            retryVotes={retryVotes}
            isHost={isHost}
            currentUserId={currentUserId}
            onRequestRemove={isHost ? setMemberToRemove : undefined}
          />
        ) : null}
      </section>

      <ConfirmDialog
        open={memberToRemove !== null}
        onOpenChange={(open) => {
          if (!open) setMemberToRemove(null)
        }}
        title={`¿Expulsar a ${memberToRemove?.displayName ?? 'esta persona'}?`}
        description="Dejará de tener acceso a la sala y su voto de la ronda activa no contará. Podrá volver a unirse si el anfitrión le facilita el enlace de invitación."
        confirmLabel="Expulsar"
        pendingLabel="Expulsando…"
        isPending={removeMember.isPending}
        onConfirm={() => {
          void handleRemoveMember()
        }}
        variant="destructive"
      />
    </>
  )
}

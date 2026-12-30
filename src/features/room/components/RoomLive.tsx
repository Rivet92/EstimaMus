import { useState } from 'react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { DEFAULT_SUIT, getSuitCssVariables, isSuit } from '@/lib/cards'
import { isDeckId } from '@/lib/decks'
import type { Item, Room } from '@/lib/types'
import { useActiveVotes } from '../queries'
import { getRoomSyncState } from '../roomSync'
import type { RoomMember, VotesStatus } from '../types'
import { useRoomRealtime } from '../useRoomRealtime'
import { RoomConnectionModal } from './RoomConnectionModal'
import { RoomHeader } from './RoomHeader'
import { RoomItemsPanel } from './RoomItemsPanel'
import { RoomErrorPage } from './RoomPageLayout'
import { RoomTable } from './RoomTable'
import { VoteHand } from './VoteHand'

export interface RoomLiveProps {
  room: Room
  members: RoomMember[]
  items: Item[]
  currentUserId: string
  onRetryMembership?: () => void
  retryingMembership?: boolean
}

interface RoomLiveConnectedProps {
  room: Room
  members: RoomMember[]
  items: Item[]
  currentMember: RoomMember
}

function RoomLiveConnected({ room, members, items, currentMember }: RoomLiveConnectedProps) {
  useRoomRealtime({
    roomId: room.id,
    userId: currentMember.userId,
  })

  const [itemsSheetOpen, setItemsSheetOpen] = useState(false)

  const suit = isSuit(room.deck_suit) ? room.deck_suit : DEFAULT_SUIT
  const deck = isDeckId(room.deck) ? room.deck : 'fibonacci'
  const sync = getRoomSyncState(room, items)
  const activeItem = sync.kind === 'active' ? sync.item : null
  const showVoteHand = activeItem?.status === 'voting'
  const votesQuery = useActiveVotes(
    room.id,
    activeItem?.id,
    activeItem?.round,
    activeItem?.status === 'voting',
  )
  const votesStatus: VotesStatus = activeItem
    ? votesQuery.isPending
      ? 'loading'
      : votesQuery.isError
        ? 'error'
        : 'ready'
    : 'ready'
  const votes = activeItem && votesQuery.data ? votesQuery.data : []
  const retryVotes = () => {
    void votesQuery.refetch()
  }
  const isHost = currentMember.role === 'host'

  return (
    <div
      style={getSuitCssVariables(suit)}
      className="bg-parchment-texture flex min-h-dvh w-full flex-col overflow-x-hidden lg:h-dvh lg:overflow-hidden"
    >
      <RoomHeader
        room={room}
        members={members}
        itemCount={items.length}
        onOpenItems={() => setItemsSheetOpen(true)}
      />

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <aside className="hidden border-gold-dark/15 bg-parchment-light/55 lg:flex lg:w-[19rem] lg:shrink-0 lg:flex-col lg:border-r xl:w-[20rem]">
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <RoomItemsPanel
              roomId={room.id}
              deck={deck}
              items={items}
              members={members}
              sync={sync}
              isHost={isHost}
            />
          </div>
        </aside>

        <main className="relative flex min-h-0 min-w-0 flex-1 flex-col lg:overflow-hidden">
          <div className="min-h-0 flex-1 p-3 sm:p-4 lg:overflow-y-auto lg:overscroll-contain lg:p-5">
            <div className="flex min-h-full flex-col">
              <RoomTable
                room={room}
                deck={deck}
                items={items}
                members={members}
                sync={sync}
                isHost={isHost}
                currentUserId={currentMember.userId}
                suit={suit}
                votes={votes}
                votesStatus={votesStatus}
                retryVotes={retryVotes}
              />
              {showVoteHand ? <div aria-hidden="true" className="h-36 shrink-0 sm:h-40" /> : null}
            </div>
          </div>

          {showVoteHand && activeItem ? (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex px-1 pb-1 sm:px-3">
              <VoteHand
                key={`${activeItem.id}:${activeItem.round}`}
                activeItem={activeItem}
                deck={deck}
                suit={suit}
                votes={votes}
                votesStatus={votesStatus}
                currentUserId={currentMember.userId}
              />
            </div>
          ) : null}
        </main>
      </div>

      <Sheet open={itemsSheetOpen} onOpenChange={setItemsSheetOpen}>
        <SheetContent
          side="right"
          className="flex h-full flex-col gap-0 p-0 data-[side=right]:w-[min(92vw,26rem)] data-[side=right]:sm:max-w-md"
        >
          <SheetHeader className="shrink-0 border-b border-gold-dark/15 p-4 pr-12">
            <SheetTitle>Elementos</SheetTitle>
            <SheetDescription>Añade, edita o revisa los elementos de la sala.</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <RoomItemsPanel
              roomId={room.id}
              deck={deck}
              items={items}
              members={members}
              sync={sync}
              isHost={isHost}
              onItemStarted={() => setItemsSheetOpen(false)}
            />
          </div>
        </SheetContent>
      </Sheet>

      <RoomConnectionModal />
    </div>
  )
}

/**
 * Vista en vivo de la sala. Solo monta el hijo conectado (y, con él, el único
 * canal de Realtime) cuando la membresía de la persona actual está confirmada.
 */
export function RoomLive({
  room,
  members,
  items,
  currentUserId,
  onRetryMembership,
  retryingMembership = false,
}: RoomLiveProps) {
  const currentMember = members.find((member) => member.userId === currentUserId)

  if (!currentMember) {
    return (
      <RoomErrorPage
        title="No se pudo confirmar tu membresía"
        message={`No apareces entre los miembros de «${room.name}». Actualiza los datos de la sala para volver a intentarlo.`}
        onRetry={onRetryMembership}
        retrying={retryingMembership}
        showIcon={false}
      />
    )
  }

  return (
    <RoomLiveConnected
      room={room}
      members={members}
      items={items}
      currentMember={currentMember}
    />
  )
}

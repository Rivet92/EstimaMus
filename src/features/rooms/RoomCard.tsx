import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router'
import { Copy, Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { GameCard } from '@/components/GameCard'
import { AppTooltip } from '@/components/AppTooltip'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { getSuitCssVariables } from '@/lib/cards'
import { getDeck } from '@/lib/decks'
import { formatDateEs } from '@/lib/format'
import { copyTextToClipboard, getRoomInviteUrl } from '@/lib/invite'
import { DeleteRoomDialog } from './DeleteRoomDialog'
import type { MyRoomSummary } from './myRooms'

const EditRoomDialog = lazy(() =>
  import('./EditRoomDialog').then((module) => ({ default: module.EditRoomDialog })),
)

interface RoomCardProps {
  room: MyRoomSummary
}

/** Tarjeta de una sala en el panel «Mis salas». */
export function RoomCard({ room }: RoomCardProps) {
  const deck = getDeck(room.deck)
  const roomUrl = `/sala/${room.code}`
  const isHost = room.role === 'host'
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  async function handleCopyInvite() {
    try {
      await copyTextToClipboard(getRoomInviteUrl(room.code))
      toast.success('Enlace de invitación copiado.')
    } catch {
      toast.error('No se pudo copiar el enlace. Inténtalo de nuevo.')
    }
  }

  return (
    <>
      <article
        style={getSuitCssVariables(room.deckSuit)}
        className="relative flex h-full w-full flex-col gap-4 overflow-hidden rounded-2xl bg-card p-5 text-card-foreground shadow-sm ring-1 ring-foreground/10 transition-shadow hover:shadow-md"
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1.5 bg-linear-to-r from-suit-bg via-suit-main to-suit-light"
        />

        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-suit-bg px-2.5 py-0.5 text-xs font-medium text-cream ring-1 ring-gold/60">
                <span aria-hidden="true" className="size-2 rounded-full bg-gold" />
                {deck.label}
              </span>
              <Badge variant={isHost ? 'default' : 'secondary'}>
                {isHost ? 'Anfitrión' : 'Miembro'}
              </Badge>
            </div>

            <h2 className="font-display text-xl leading-snug font-semibold text-ink">
              <Link to={roomUrl} className="focus-ring rounded-sm hover:underline">
                {room.name}
              </Link>
            </h2>

            <p className="text-xs text-muted-foreground">
              Creada el{' '}
              <span className="font-medium text-ink">{formatDateEs(room.createdAt)}</span>
            </p>
          </div>

          <div className="hidden shrink-0 sm:block">
            <GameCard
              deck={room.deck}
              suit={room.deckSuit}
              value={deck.previewCard}
              loading="lazy"
              decoding="async"
              sizes="40px"
              forceIllustrated
              className="h-auto w-10 -rotate-6 object-cover shadow-md"
            />
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-3 rounded-xl bg-muted/60 p-3">
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">Elementos</dt>
            <dd className="font-display text-lg font-semibold text-ink">{room.itemCount}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">Estimados</dt>
            <dd className="font-display text-lg font-semibold text-ink">{room.estimatedCount}</dd>
          </div>
        </dl>

        <div className="mt-auto flex flex-wrap items-center gap-2">
          <Button asChild size="sm" className="h-8 px-3">
            <Link to={roomUrl}>Entrar</Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 px-3"
            onClick={() => void handleCopyInvite()}
            aria-label={`Copiar invitación de ${room.name}`}
          >
            <Copy aria-hidden="true" />
            Copiar invitación
          </Button>

          {isHost ? (
            <div className="ml-auto flex items-center gap-1.5">
              <AppTooltip content="Editar sala">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="bg-card"
                  aria-label={`Editar sala ${room.name}`}
                  onClick={() => setEditOpen(true)}
                >
                  <Pencil aria-hidden="true" />
                </Button>
              </AppTooltip>
              <AppTooltip content="Eliminar sala">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="bg-card text-destructive hover:bg-destructive/10 hover:text-destructive"
                  aria-label={`Eliminar sala ${room.name}`}
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </AppTooltip>
            </div>
          ) : null}
        </div>
      </article>

      {editOpen ? (
        <Suspense fallback={null}>
          <EditRoomDialog room={room} open={editOpen} onOpenChange={setEditOpen} />
        </Suspense>
      ) : null}
      {deleteOpen ? (
        <DeleteRoomDialog room={room} open={deleteOpen} onOpenChange={setDeleteOpen} />
      ) : null}
    </>
  )
}

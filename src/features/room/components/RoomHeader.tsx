import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  ArrowLeft,
  Copy,
  EllipsisVertical,
  ListChecks,
  Loader2,
  LogOut,
  Trash2,
  UserRoundCog,
} from 'lucide-react'
import { toast } from 'sonner'
import { AppTooltip } from '@/components/AppTooltip'
import { Brand } from '@/components/Brand'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useAuth } from '@/features/auth/useAuth'
import { UserMenu } from '@/features/auth/UserMenu'
import { DeleteRoomDialog } from '@/features/rooms/DeleteRoomDialog'
import { getRoomInviteUrl, shareInviteLink } from '@/lib/invite'
import { translateRpcError } from '@/lib/rpcErrors'
import type { Room } from '@/lib/types'
import type { RoomMember } from '../types'
import { useLeaveRoom, useTransferHost } from '../mutations'

export interface RoomHeaderProps {
  room: Room
  members: RoomMember[]
  itemCount: number
  onOpenItems: () => void
}

type LifecycleDialog = 'leave' | 'delete' | 'transfer'

/** Cabecera fija de la sala: identidad, invitación, conexión, panel móvil y cuenta. */
export function RoomHeader({ room, members, itemCount, onOpenItems }: RoomHeaderProps) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const isHost = user?.id === room.host_id
  const [dialog, setDialog] = useState<LifecycleDialog | null>(null)
  const [transferTarget, setTransferTarget] = useState<string | null>(null)
  const leaveRoom = useLeaveRoom(room.id)
  const transferHost = useTransferHost(room.id)
  const isLifecyclePending = leaveRoom.isPending || transferHost.isPending
  const itemCountLabel = `${itemCount} ${itemCount === 1 ? 'elemento' : 'elementos'}`
  const transferableMembers = members.filter((member) => member.userId !== user?.id)

  async function handleCopyInvite() {
    try {
      const result = await shareInviteLink(getRoomInviteUrl(room.code), room.name)
      if (result === 'shared') toast.success('Invitación compartida.')
      else if (result === 'copied') toast.success('Enlace de invitación copiado.')
    } catch {
      toast.error('No se pudo copiar el enlace de invitación. Inténtalo de nuevo.')
    }
  }

  async function handleLeave() {
    if (isLifecyclePending) return
    try {
      await leaveRoom.mutateAsync()
      toast.success('Has salido de la sala.')
      navigate('/', { replace: true })
    } catch (error) {
      toast.error(translateRpcError(error))
    }
  }

  async function handleTransfer() {
    if (isLifecyclePending || !transferTarget) return
    const target = transferableMembers.find((member) => member.userId === transferTarget)
    try {
      await transferHost.mutateAsync({ newHostId: transferTarget })
      toast.success(
        target
          ? `Ahora ${target.displayName} es el anfitrión de la sala.`
          : 'Anfitrión transferido.',
      )
      setDialog(null)
      setTransferTarget(null)
    } catch (error) {
      toast.error(translateRpcError(error))
    }
  }

  return (
    <>
      <header className="shrink-0 border-b border-gold-dark/15 bg-parchment-light/70">
        <div className="flex flex-col gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Link to="/" className="focus-ring rounded-md" aria-label="EstimaMus, Mis salas">
              <Brand size="sm" />
            </Link>

            <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
              <UserMenu />
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-x-4 sm:gap-y-2.5">
            <div className="flex min-w-0 items-center gap-2 sm:flex-1 sm:basis-56">
              <AppTooltip content="Volver a Mis salas">
                <Button
                  asChild
                  variant="outline"
                  size="icon"
                  className="size-10 shrink-0 bg-card"
                  aria-label="Volver a Mis salas"
                >
                  <Link to="/">
                    <ArrowLeft aria-hidden="true" className="size-4" />
                  </Link>
                </Button>
              </AppTooltip>
              <h1 className="min-w-0 font-display text-2xl leading-tight font-semibold break-words text-ink sm:text-3xl">
                {room.name}
              </h1>
            </div>

            <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
              <Button
                type="button"
                variant="secondary"
                className="h-10 gap-2 lg:hidden"
                onClick={onOpenItems}
                aria-haspopup="dialog"
                aria-label={`Elementos de la sala (${itemCountLabel})`}
              >
                <ListChecks aria-hidden="true" />
                Elementos
                <span
                  aria-hidden="true"
                  className="inline-flex min-w-5 items-center justify-center rounded-full bg-foreground px-1.5 text-xs font-semibold text-background"
                >
                  {itemCount}
                </span>
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="hidden h-10 bg-card sm:inline-flex"
                  onClick={() => {
                    void handleCopyInvite()
                  }}
                >
                  <Copy aria-hidden="true" />
                  Copiar invitación
                </Button>

                <div className="sm:hidden">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-10 bg-card"
                        aria-label="Opciones de sala"
                      >
                        <EllipsisVertical aria-hidden="true" className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem
                        onSelect={() => {
                          void handleCopyInvite()
                        }}
                      >
                        <Copy aria-hidden="true" />
                        Copiar invitación
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      {isHost ? (
                        <>
                          <DropdownMenuItem
                            onSelect={() => {
                              setTransferTarget(null)
                              setDialog('transfer')
                            }}
                          >
                            <UserRoundCog aria-hidden="true" />
                            Transferir anfitrión
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onSelect={() => setDialog('delete')}
                          >
                            <Trash2 aria-hidden="true" />
                            Eliminar sala
                          </DropdownMenuItem>
                        </>
                      ) : (
                        <DropdownMenuItem onSelect={() => setDialog('leave')}>
                          <LogOut aria-hidden="true" />
                          Salir de la sala
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {isHost ? (
                  <>
                    <AppTooltip content="Transferir anfitrión">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="hidden size-10 bg-card sm:inline-flex"
                        aria-label="Transferir anfitrión"
                        onClick={() => {
                          setTransferTarget(null)
                          setDialog('transfer')
                        }}
                      >
                        <UserRoundCog aria-hidden="true" className="size-4" />
                      </Button>
                    </AppTooltip>
                    <AppTooltip content="Eliminar sala">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="hidden size-10 bg-card text-destructive hover:bg-destructive/10 hover:text-destructive sm:inline-flex"
                        aria-label="Eliminar sala"
                        onClick={() => setDialog('delete')}
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </Button>
                    </AppTooltip>
                  </>
                ) : (
                  <AppTooltip content="Salir de la sala">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="hidden size-10 bg-card sm:inline-flex"
                      aria-label="Salir de la sala"
                      onClick={() => setDialog('leave')}
                    >
                      <LogOut aria-hidden="true" className="size-4" />
                    </Button>
                  </AppTooltip>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <ConfirmDialog
        open={dialog === 'leave'}
        onOpenChange={(open) => setDialog(open ? 'leave' : null)}
        title="¿Salir de la sala?"
        description={
          <>
            Dejarás de ver la sala «{room.name}» y tu voto de la ronda activa no contará. Podrás
            volver a entrar con el enlace de invitación si sigues teniendo acceso.
          </>
        }
        confirmLabel="Salir de la sala"
        pendingLabel="Saliendo…"
        isPending={leaveRoom.isPending}
        onConfirm={() => {
          void handleLeave()
        }}
        icon={<LogOut aria-hidden="true" />}
      />

      <DeleteRoomDialog
        room={room}
        open={dialog === 'delete'}
        onOpenChange={(open) => setDialog(open ? 'delete' : null)}
        onDeleted={() => navigate('/', { replace: true })}
      />

      <Dialog
        open={dialog === 'transfer'}
        onOpenChange={(open) => {
          if (!open && transferHost.isPending) return
          setDialog(open ? 'transfer' : null)
          if (!open) setTransferTarget(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Transferir anfitrión</DialogTitle>
            <DialogDescription>
              Elige a la persona que pasará a ser anfitriona de «{room.name}». Tú pasarás a ser
              miembro y podrás salir de la sala. Esta acción no se puede deshacer desde la interfaz.
            </DialogDescription>
          </DialogHeader>
          {transferableMembers.length === 0 ? (
            <p className="text-sm text-ink-soft">
              No hay otros miembros en la sala a quienes transferir el rol.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              <span id="transfer-host-label" className="text-sm font-medium text-ink">
                Nuevo anfitrión
              </span>
              <Select value={transferTarget ?? ''} onValueChange={setTransferTarget}>
                <SelectTrigger aria-labelledby="transfer-host-label" className="w-full bg-card">
                  <SelectValue placeholder="Selecciona una persona" />
                </SelectTrigger>
                <SelectContent>
                  {transferableMembers.map((member) => (
                    <SelectItem key={member.userId} value={member.userId}>
                      {member.displayName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="h-9"
              disabled={transferHost.isPending}
              onClick={() => {
                setDialog(null)
                setTransferTarget(null)
              }}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              className="h-9"
              disabled={transferHost.isPending || !transferTarget}
              aria-busy={transferHost.isPending}
              onClick={() => {
                void handleTransfer()
              }}
            >
              {transferHost.isPending ? (
                <Loader2 aria-hidden="true" className="animate-spin" />
              ) : (
                <UserRoundCog aria-hidden="true" />
              )}
              {transferHost.isPending ? 'Transfiriendo…' : 'Transferir anfitrión'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

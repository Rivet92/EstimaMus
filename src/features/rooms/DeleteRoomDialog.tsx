import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { useDeleteRoom } from '@/features/room/mutations'
import { translateRpcError } from '@/lib/rpcErrors'
import type { MyRoomSummary } from './myRooms'

interface DeleteRoomDialogProps {
  room: Pick<MyRoomSummary, 'id' | 'name'>
  open: boolean
  onOpenChange: (open: boolean) => void
  onDeleted?: () => void
}

/** Confirmación para eliminar una sala. */
export function DeleteRoomDialog({
  room,
  open,
  onOpenChange,
  onDeleted,
}: DeleteRoomDialogProps) {
  const deleteRoom = useDeleteRoom(room.id)

  async function handleDelete() {
    if (deleteRoom.isPending) return
    try {
      await deleteRoom.mutateAsync()
      toast.success('Sala eliminada.')
      onOpenChange(false)
      onDeleted?.()
    } catch (error) {
      toast.error(translateRpcError(error))
    }
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="¿Eliminar la sala?"
      description={
        <>
          Se borrarán «{room.name}», sus elementos, votos y membresías. Esta acción no se puede
          deshacer.
        </>
      }
      confirmLabel="Eliminar sala"
      pendingLabel="Eliminando…"
      isPending={deleteRoom.isPending}
      onConfirm={() => {
        void handleDelete()
      }}
      icon={<Trash2 aria-hidden="true" />}
      variant="destructive"
    />
  )
}
